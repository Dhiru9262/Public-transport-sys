import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import SeatMap from "../../components/SeatMap";
import socket from "../../socket";

import api from "../../api/axios";

const TripDetails = () => {
  const { tripId } = useParams();

  const location = useLocation();

  const navigate = useNavigate();

  const fromStop = location.state?.fromStop;

  const toStop = location.state?.toStop;

  const [trip, setTrip] = useState(null);

  const [seats, setSeats] = useState([]);

  const [selectedSeat, setSelectedSeat] = useState("");

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const loadSeats = async () => {
    try {
      const response = await api.get(`/trips/${tripId}/seats`, {
        params: {
          fromStop,
          toStop,
        },
      });

      setSeats(response.data.seats || []);
    } catch (error) {
      console.error("Seat refresh error:", error);
    }
  };

  // ======================================
  // LOAD TRIP + SEATS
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

        // --------------------------
        // Trip details
        // --------------------------

        const tripResponse = await api.get(`/customer/trips/${tripId}`, {
          params: {
            fromStop,
            toStop,
          },
        });

        setTrip(tripResponse.data.trip);

        // --------------------------
        // Seat availability
        // --------------------------

        await loadSeats();
      } catch (error) {
        console.error(error);

        setError(
          error.response?.data?.message || "Unable to load trip details",
        );
      } finally {
        setLoading(false);
      }
    };

    loadTripDetails();
  }, [tripId, fromStop, toStop]);

  useEffect(() => {
    if (!tripId) {
      return;
    }

    // ======================================
    // CONNECT
    // ======================================

    socket.connect();

    // ======================================
    // JOIN TRIP ROOM
    // ======================================

    socket.emit("joinTrip", tripId);

    // ======================================
    // RECEIVE SEAT UPDATE
    // ======================================

    const handleSeatUpdate = (data) => {
      console.log("Real-time seat update:", data);

      if (String(data.tripId) !== String(tripId)) {
        return;
      }

      // Re-fetch using the current
      // customer's journey segment.
      loadSeats();
    };

    socket.on("seat:update", handleSeatUpdate);

    // ======================================
    // CLEANUP
    // ======================================

    return () => {
      socket.emit("leaveTrip", tripId);

      socket.off("seat:update", handleSeatUpdate);

      socket.disconnect();
    };
  }, [tripId, fromStop, toStop]);

  // ======================================
  // SELECT SEAT
  // ======================================

  const handleSeatSelect = (seat) => {
    if (seat.status !== "AVAILABLE") {
      return;
    }

    setSelectedSeat(seat.seatNumber);
  };

  // ======================================
  // CONTINUE
  // ======================================

  const handleContinue = () => {
    if (!selectedSeat) {
      setError("Please select a seat");

      return;
    }

    navigate(`/customer/trips/${tripId}/lock`, {
      state: {
        fromStop,
        toStop,
        selectedSeat,
        trip,
      },
    });
  };

  if (loading) {
    return <div>Loading trip details...</div>;
  }

  if (error) {
    return (
      <div>
        <p>{error}</p>

        <button onClick={() => navigate("/customer/search")}>
          Back to Search
        </button>
      </div>
    );
  }

  if (!trip) {
    return <div>Trip not found.</div>;
  }

  return (
    <main className="page-container trip-details-page">
      <button
        className="back-button"
        onClick={() => navigate("/customer/search")}
      >
        ← Back to search
      </button>

      {/* ================================= */}
      {/* TRIP HEADER */}
      {/* ================================= */}

      <section className="trip-header card">
        <div>
          <span className="trip-label">YOUR JOURNEY</span>

          <h1>{trip.route.name}</h1>

          <div className="journey-route">
            <strong>{trip.boardingStop.name}</strong>

            <span>→</span>

            <strong>{trip.droppingStop.name}</strong>
          </div>
        </div>

        <div className="trip-price">
          <span>Total Fare</span>

          <strong>₹{trip.fare}</strong>
        </div>
      </section>

      {/* ================================= */}
      {/* TRIP INFO */}
      {/* ================================= */}

      <section className="trip-info-card card">
        <div>
          <span>Date</span>

          <strong>{new Date(trip.date).toLocaleDateString()}</strong>
        </div>

        <div>
          <span>Departure</span>

          <strong>{trip.departureTime}</strong>
        </div>

        <div>
          <span>Arrival</span>

          <strong>{trip.arrivalTime}</strong>
        </div>

        <div>
          <span>Vehicle</span>

          <strong>{trip.vehicle.type}</strong>
        </div>

        <div>
          <span>Vehicle Number</span>

          <strong>{trip.vehicle.vehicleNumber}</strong>
        </div>
      </section>

      {/* ================================= */}
      {/* SEAT SECTION */}
      {/* ================================= */}

      <section className="seat-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">CHOOSE YOUR SEAT</p>

            <h2>Select a comfortable seat</h2>
          </div>

          {selectedSeat && (
            <div className="selected-seat-info">
              <span>Selected seat</span>

              <strong>{selectedSeat}</strong>
            </div>
          )}
        </div>

        <SeatMap
          seats={seats}
          selectedSeat={selectedSeat}
          onSeatSelect={handleSeatSelect}
        />
      </section>

      {/* ================================= */}
      {/* BOTTOM ACTION */}
      {/* ================================= */}

      <div className="booking-action-bar">
        <div>
          <span>Total</span>

          <strong>₹{trip.fare}</strong>
        </div>

        <button
          className="primary-button"
          disabled={!selectedSeat}
          onClick={handleContinue}
        >
          {selectedSeat
            ? `Continue with Seat ${selectedSeat}`
            : "Select a Seat"}
        </button>
      </div>
    </main>
  );
};

export default TripDetails;
