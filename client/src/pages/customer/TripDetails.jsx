import { useCallback, useEffect, useState } from "react";
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";

import SeatMap from "../../components/SeatMap";
import socket from "../../socket";

import api from "../../api/axios";

const TripDetails = () => {
  const { tripId } = useParams();

  const location = useLocation();

  const navigate = useNavigate();

  const [searchParams] = useSearchParams();

  // ======================================
  // JOURNEY INFORMATION
  // ======================================

  const fromStop = location.state?.fromStop || searchParams.get("from");

  const toStop = location.state?.toStop || searchParams.get("to");

  const searchedDate = location.state?.date || searchParams.get("date");

  // ======================================
  // STATE
  // ======================================

  const [trip, setTrip] = useState(null);

  const [seats, setSeats] = useState([]);

  // MULTIPLE SEATS
  const [selectedSeats, setSelectedSeats] = useState([]);

  const [loading, setLoading] = useState(true);

  const [refreshingSeats, setRefreshingSeats] = useState(false);

  const [error, setError] = useState("");

  // ======================================
  // LOAD SEATS
  // ======================================

  const loadSeats = useCallback(
    async (showLoading = false) => {
      if (!tripId || !fromStop || !toStop) {
        return;
      }

      try {
        if (showLoading) {
          setRefreshingSeats(true);
        }

        const response = await api.get(`/trips/${tripId}/seats`, {
          params: {
            fromStop,
            toStop,
          },
        });

        const availableSeats = response.data.seats || [];

        setSeats(availableSeats);

        // ==================================
        // REMOVE SEATS THAT BECAME UNAVAILABLE
        // ==================================

        setSelectedSeats((currentSeats) => {
          const stillAvailable = currentSeats.filter((selectedSeat) => {
            const seat = availableSeats.find(
              (item) => item.seatNumber === selectedSeat,
            );

            return seat && seat.status === "AVAILABLE";
          });

          return stillAvailable;
        });
      } catch (error) {
        console.error("Seat refresh error:", error);

        if (showLoading) {
          setError(
            error.response?.data?.message || "Unable to load seat availability",
          );
        }
      } finally {
        if (showLoading) {
          setRefreshingSeats(false);
        }
      }
    },
    [tripId, fromStop, toStop],
  );

  // ======================================
  // LOAD TRIP
  // ======================================

  useEffect(() => {
    const loadTripDetails = async () => {
      try {
        setLoading(true);

        setError("");

        if (!fromStop || !toStop) {
          setError("Journey information is missing. Please search again.");

          return;
        }

        const tripResponse = await api.get(`/customer/trips/${tripId}`, {
          params: {
            fromStop,
            toStop,
          },
        });

        setTrip(tripResponse.data.trip);

        await loadSeats(true);
      } catch (error) {
        console.error("Load trip details error:", error);

        setError(
          error.response?.data?.message || "Unable to load trip details",
        );
      } finally {
        setLoading(false);
      }
    };

    loadTripDetails();
  }, [tripId, fromStop, toStop, loadSeats]);

  // ======================================
  // REAL-TIME SEAT UPDATES
  // ======================================

  useEffect(() => {
    if (!tripId) {
      return;
    }

    socket.connect();

    socket.emit("joinTrip", tripId);

    const handleSeatUpdate = (data) => {
      console.log("Real-time seat update:", data);

      if (String(data.tripId) !== String(tripId)) {
        return;
      }

      loadSeats(false);
    };

    socket.on("seat:update", handleSeatUpdate);

    return () => {
      socket.emit("leaveTrip", tripId);

      socket.off("seat:update", handleSeatUpdate);

      socket.disconnect();
    };
  }, [tripId, loadSeats]);

  // ======================================
  // SELECT / DESELECT SEAT
  // ======================================

  const handleSeatSelect = (seat) => {
    if (!seat) {
      return;
    }

    if (seat.status !== "AVAILABLE") {
      return;
    }

    setError("");

    setSelectedSeats((currentSeats) => {
      const alreadySelected = currentSeats.includes(seat.seatNumber);

      // Remove seat
      if (alreadySelected) {
        return currentSeats.filter(
          (seatNumber) => seatNumber !== seat.seatNumber,
        );
      }

      // Add seat
      return [...currentSeats, seat.seatNumber];
    });
  };

  // ======================================
  // TOTAL FARE
  // ======================================

  const farePerSeat = Number(trip?.fare) || 0;

  const totalFare = farePerSeat * selectedSeats.length;

  // ======================================
  // CONTINUE
  // ======================================

  const handleContinue = () => {
    setError("");

    if (selectedSeats.length === 0) {
      setError("Please select at least one seat.");

      return;
    }

    // ==================================
    // VERIFY ALL SELECTED SEATS
    // ==================================

    const unavailableSeat = selectedSeats.find((selectedSeat) => {
      const seat = seats.find((item) => item.seatNumber === selectedSeat);

      return !seat || seat.status !== "AVAILABLE";
    });

    if (unavailableSeat) {
      setSelectedSeats((currentSeats) =>
        currentSeats.filter((seatNumber) => {
          const seat = seats.find((item) => item.seatNumber === seatNumber);

          return seat && seat.status === "AVAILABLE";
        }),
      );

      setError(
        `Seat ${unavailableSeat} is no longer available. Please select again.`,
      );

      return;
    }

    // ==================================
    // GO TO SEAT LOCK
    // ==================================

    navigate(`/customer/trips/${tripId}/lock`, {
      state: {
        fromStop,
        toStop,

        // New multiple-seat field
        selectedSeats,

        // Backward compatibility
        selectedSeat: selectedSeats[0],

        trip,

        date: searchedDate,

        totalFare,
      },
    });
  };

  // ======================================
  // BACK TO SEARCH
  // ======================================

  const handleBackToSearch = () => {
    navigate("/customer/search", {
      state: {
        fromStop,
        toStop,
        date: searchedDate,
        searched: false,
      },
    });
  };

  // ======================================
  // LOADING
  // ======================================

  if (loading) {
    return (
      <main className="page-container">
        <div className="loading-state">Loading trip details...</div>
      </main>
    );
  }

  // ======================================
  // ERROR
  // ======================================

  if (error && !trip) {
    return (
      <main className="page-container">
        <div className="error-message">{error}</div>

        <button
          type="button"
          className="primary-button"
          onClick={handleBackToSearch}
        >
          ← Back to Search
        </button>
      </main>
    );
  }

  // ======================================
  // TRIP NOT FOUND
  // ======================================

  if (!trip) {
    return (
      <main className="page-container">
        <div className="empty-state">
          <div className="empty-icon">🚌</div>

          <h3>Trip not found</h3>

          <p>This trip may no longer be available.</p>

          <button
            type="button"
            className="primary-button"
            onClick={handleBackToSearch}
          >
            Back to Search
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="page-container trip-details-page">
      {/* ======================================
          BACK
          ====================================== */}

      <button
        type="button"
        className="back-button"
        onClick={handleBackToSearch}
      >
        ← Back to search
      </button>

      {/* ======================================
          TRIP HEADER
          ====================================== */}

      <section className="trip-header card">
        <div>
          <span className="trip-label">YOUR JOURNEY</span>

          <h1>{trip.route?.name || "Bus Trip"}</h1>

          <div className="journey-route">
            <strong>{trip.boardingStop?.name || fromStop || "-"}</strong>

            <span>→</span>

            <strong>{trip.droppingStop?.name || toStop || "-"}</strong>
          </div>
        </div>

        <div className="trip-price">
          <span>Fare / Seat</span>

          <strong>₹{farePerSeat}</strong>
        </div>
      </section>

      {/* ======================================
          TRIP INFORMATION
          ====================================== */}

      <section className="trip-info-card card">
        <div>
          <span>Date</span>

          <strong>
            {trip.date
              ? new Date(trip.date).toLocaleDateString()
              : searchedDate
                ? new Date(searchedDate).toLocaleDateString()
                : "-"}
          </strong>
        </div>

        <div>
          <span>Departure</span>

          <strong>{trip.departureTime || "-"}</strong>
        </div>

        <div>
          <span>Arrival</span>

          <strong>{trip.arrivalTime || "-"}</strong>
        </div>

        <div>
          <span>Vehicle</span>

          <strong>{trip.vehicle?.type || "-"}</strong>
        </div>

        <div>
          <span>Vehicle Number</span>

          <strong>{trip.vehicle?.vehicleNumber || "-"}</strong>
        </div>
      </section>

      {/* ======================================
          ERROR
          ====================================== */}

      {error && <div className="error-message">{error}</div>}

      {/* ======================================
          SEAT SECTION
          ====================================== */}

      <section className="seat-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">CHOOSE YOUR SEAT</p>

            <h2>Select your seats</h2>

            <p className="seat-selection-help">
              You can select multiple seats for this journey.
            </p>
          </div>

          {selectedSeats.length > 0 && (
            <div className="selected-seat-info">
              <span>
                {selectedSeats.length === 1
                  ? "Selected seat"
                  : "Selected seats"}
              </span>

              <strong>{selectedSeats.join(", ")}</strong>
            </div>
          )}
        </div>

        {/* ==================================
            SEAT REFRESH
            ================================== */}

        {refreshingSeats && (
          <div className="seat-refresh-message">
            Updating seat availability...
          </div>
        )}

        {/* ==================================
            SEAT MAP
            ================================== */}

        <SeatMap
          seats={seats}
          selectedSeats={selectedSeats}
          selectedSeat={selectedSeats[0] || ""}
          onSeatSelect={handleSeatSelect}
        />
      </section>

      {/* ======================================
          DESKTOP / MOBILE BOOKING BAR
          ====================================== */}

      <div className="booking-action-bar">
        <div className="booking-summary">
          <span>
            {selectedSeats.length}{" "}
            {selectedSeats.length === 1 ? "seat" : "seats"} selected
          </span>

          <strong>₹{totalFare}</strong>
        </div>

        <button
          type="button"
          className="primary-button booking-proceed-button"
          disabled={selectedSeats.length === 0 || refreshingSeats}
          onClick={handleContinue}
        >
          {selectedSeats.length === 0
            ? "Select a Seat"
            : `Proceed with ${selectedSeats.length} ${
                selectedSeats.length === 1 ? "Seat" : "Seats"
              } →`}
        </button>
      </div>
    </main>
  );
};

export default TripDetails;
