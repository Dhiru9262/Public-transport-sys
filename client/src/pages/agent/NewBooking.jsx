import { useEffect, useState } from "react";

import { useLocation, useNavigate, useParams } from "react-router-dom";

import api from "../../api/axios";

const NewBooking = () => {
  const { tripId } = useParams();

  const location = useLocation();

  const navigate = useNavigate();

  const [trip, setTrip] = useState(location.state?.trip || null);

  const [seats, setSeats] = useState([]);

  const [loading, setLoading] = useState(!trip);

  const [loadingSeats, setLoadingSeats] = useState(false);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState(null);

  const [form, setForm] = useState({
    passengerName: "",
    passengerPhone: "",
    passengerEmail: "",
    boardingStop: "",
    droppingStop: "",
    seatNumber: "",
    paymentMethod: "CASH",
  });

  // ======================================
  // LOAD TRIP IF PAGE WAS DIRECTLY OPENED
  // ======================================

  useEffect(() => {
    if (trip) {
      return;
    }

    const loadTrip = async () => {
      try {
        setLoading(true);

        const response = await api.get("/driver/trips");

        const foundTrip = (response.data.trips || []).find(
          (item) => String(item.tripId) === String(tripId),
        );

        if (!foundTrip) {
          setError("Trip not found");

          return;
        }

        setTrip(foundTrip);
      } catch (error) {
        console.error("Load trip error:", error);

        setError(error.response?.data?.message || "Unable to load trip");
      } finally {
        setLoading(false);
      }
    };

    loadTrip();
  }, [trip, tripId]);

  // ======================================
  // FORM CHANGE
  // ======================================

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    if (name === "boardingStop" || name === "droppingStop") {
      setForm((current) => ({
        ...current,
        [name]: value,
        seatNumber: "",
      }));
    }
  };

  // ======================================
  // LOAD AVAILABLE SEATS
  // ======================================

  useEffect(() => {
    if (!form.boardingStop || !form.droppingStop) {
      setSeats([]);

      return;
    }

    const loadSeats = async () => {
      try {
        setLoadingSeats(true);

        setError("");

        const response = await api.get(`/trips/${tripId}/seats`, {
          params: {
            fromStop: form.boardingStop,

            toStop: form.droppingStop,
          },
        });

        setSeats(response.data.seats || []);
      } catch (error) {
        console.error("Load seats error:", error);

        setSeats([]);

        setError(error.response?.data?.message || "Unable to load seats");
      } finally {
        setLoadingSeats(false);
      }
    };

    loadSeats();
  }, [tripId, form.boardingStop, form.droppingStop]);

  // ======================================
  // SUBMIT BOOKING
  // ======================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");

    if (!form.passengerName.trim()) {
      setError("Passenger name is required");

      return;
    }

    if (!form.passengerPhone.trim()) {
      setError("Passenger phone is required");

      return;
    }

    if (!form.boardingStop || !form.droppingStop) {
      setError("Please select boarding and dropping stops");

      return;
    }

    if (!form.seatNumber) {
      setError("Please select a seat");

      return;
    }

    try {
      setSaving(true);

      const response = await api.post(`/driver/trips/${tripId}/bookings`, {
        passengerName: form.passengerName,

        passengerPhone: form.passengerPhone,

        passengerEmail: form.passengerEmail,

        boardingStop: form.boardingStop,

        droppingStop: form.droppingStop,

        seatNumber: form.seatNumber,

        paymentMethod: form.paymentMethod,
      });

      setSuccess(response.data.booking);

      setForm({
        passengerName: "",
        passengerPhone: "",
        passengerEmail: "",
        boardingStop: "",
        droppingStop: "",
        seatNumber: "",
        paymentMethod: "CASH",
      });

      setSeats([]);
    } catch (error) {
      console.error("Offline booking error:", error);

      setError(error.response?.data?.message || "Unable to create booking");
    } finally {
      setSaving(false);
    }
  };

  // ======================================
  // LOADING
  // ======================================

  if (loading) {
    return (
      <main className="page-container">
        <div className="loading-state">Loading trip...</div>
      </main>
    );
  }

  // ======================================
  // ERROR
  // ======================================

  if (!trip) {
    return (
      <main className="page-container">
        <div className="error-message">{error || "Trip not found"}</div>
      </main>
    );
  }

  const stops = trip.route?.stops || [];

  return (
    <main className="page-container agent-booking-page">
      {/* HEADER */}

      <div className="page-heading">
        <button
          className="back-button"
          onClick={() => navigate("/agent/trips")}
        >
          ← My Trips
        </button>

        <p className="eyebrow">OFFLINE BOOKING</p>

        <h1>New Passenger Booking</h1>

        <p>
          {trip.route?.name}
          {" · "}
          {new Date(trip.date).toLocaleDateString()}
          {" · "}
          {trip.departureTime}
        </p>
      </div>

      {/* ERROR */}

      {error && <div className="error-message">{error}</div>}

      {/* SUCCESS */}

      {success && (
        <section className="card booking-success-card">
          <div className="success-icon">✓</div>

          <p className="eyebrow">BOOKING CONFIRMED</p>

          <h2>{success.bookingNumber}</h2>

          <div className="booking-success-details">
            <div>
              <span>Passenger</span>

              <strong>{success.passengerName}</strong>
            </div>

            <div>
              <span>Phone</span>

              <strong>{success.passengerPhone}</strong>
            </div>

            <div>
              <span>Seat</span>

              <strong>{success.seatNumber}</strong>
            </div>

            <div>
              <span>Fare</span>

              <strong>₹{success.fare}</strong>
            </div>
          </div>

          <div className="form-actions">
            <button
              className="secondary-button"
              onClick={() => navigate(`/agent/trips/${tripId}/passengers`)}
            >
              View Passengers
            </button>

            <button className="primary-button" onClick={() => setSuccess(null)}>
              New Booking
            </button>
          </div>
        </section>
      )}

      {/* BOOKING FORM */}

      {!success && (
        <section className="card">
          <form onSubmit={handleSubmit}>
            {/* PASSENGER */}

            <div className="form-section">
              <p className="eyebrow">PASSENGER</p>

              <h2>Passenger Details</h2>

              <div className="form-grid">
                <div className="input-group">
                  <label>Full Name</label>

                  <input
                    name="passengerName"
                    value={form.passengerName}
                    onChange={handleChange}
                    placeholder="Enter passenger name"
                  />
                </div>

                <div className="input-group">
                  <label>Phone</label>

                  <input
                    name="passengerPhone"
                    value={form.passengerPhone}
                    onChange={handleChange}
                    placeholder="Enter phone number"
                  />
                </div>

                <div className="input-group">
                  <label>
                    Email <span>(optional)</span>
                  </label>

                  <input
                    type="email"
                    name="passengerEmail"
                    value={form.passengerEmail}
                    onChange={handleChange}
                    placeholder="Enter email"
                  />
                </div>
              </div>
            </div>

            {/* JOURNEY */}

            <div className="form-section">
              <p className="eyebrow">JOURNEY</p>

              <h2>Select Journey</h2>

              <div className="form-grid">
                <div className="input-group">
                  <label>Boarding Stop</label>

                  <select
                    name="boardingStop"
                    value={form.boardingStop}
                    onChange={handleChange}
                  >
                    <option value="">Select boarding stop</option>

                    {stops
                      .sort((a, b) => a.sequence - b.sequence)
                      .map((stop) => (
                        <option key={stop._id} value={stop._id}>
                          {stop.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="input-group">
                  <label>Dropping Stop</label>

                  <select
                    name="droppingStop"
                    value={form.droppingStop}
                    onChange={handleChange}
                  >
                    <option value="">Select dropping stop</option>

                    {stops
                      .filter(
                        (stop) =>
                          !form.boardingStop ||
                          stop.sequence >
                            (stops.find(
                              (item) =>
                                String(item._id) === String(form.boardingStop),
                            )?.sequence || 0),
                      )
                      .map((stop) => (
                        <option key={stop._id} value={stop._id}>
                          {stop.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            </div>

            {/* SEAT */}

            <div className="form-section">
              <p className="eyebrow">SEAT</p>

              <h2>Select Seat</h2>

              {!form.boardingStop || !form.droppingStop ? (
                <p className="form-help">
                  Select boarding and dropping stops first.
                </p>
              ) : loadingSeats ? (
                <p className="form-help">Loading available seats...</p>
              ) : seats.length === 0 ? (
                <p className="form-help">
                  No seats available for this journey segment.
                </p>
              ) : (
                <div className="agent-seat-grid">
                  {seats.map((seat) => {
                    const seatNumber =
                      typeof seat === "object" ? seat.seatNumber : seat;

                    return (
                      <button
                        type="button"
                        key={seatNumber}
                        className={`agent-seat ${
                          String(form.seatNumber) === String(seatNumber)
                            ? "selected"
                            : ""
                        }`}
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            seatNumber: String(seatNumber),
                          }))
                        }
                      >
                        {seatNumber}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* PAYMENT */}

            <div className="form-section">
              <p className="eyebrow">PAYMENT</p>

              <h2>Payment Method</h2>

              <select
                name="paymentMethod"
                value={form.paymentMethod}
                onChange={handleChange}
              >
                <option value="CASH">Cash</option>

                <option value="COUNTER">Counter</option>
              </select>
            </div>

            {/* ACTIONS */}

            <div className="form-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => navigate("/agent/trips")}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                {saving ? "Creating Booking..." : "Confirm Offline Booking"}
              </button>
            </div>
          </form>
        </section>
      )}
    </main>
  );
};

export default NewBooking;
