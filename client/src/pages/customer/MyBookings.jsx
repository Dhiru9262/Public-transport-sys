import { useEffect, useState } from "react";

import { Link } from "react-router-dom";

import api from "../../api/axios";

const MyBookings = () => {
  const [bookings, setBookings] = useState([]);

  const [cancellingId, setCancellingId] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const handleCancel = async (bookingId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this booking? The payment will be refunded.",
    );

    if (!confirmed) {
      return;
    }

    try {
      setCancellingId(bookingId);

      const response = await api.patch(`/bookings/${bookingId}/cancel`);

      alert(response.data.message);

      // Refresh booking list

      const bookingsResponse = await api.get("/customer/bookings");

      setBookings(bookingsResponse.data.bookings || []);
    } catch (error) {
      console.error("Cancel booking error:", error);

      alert(error.response?.data?.message || "Unable to cancel booking");
    } finally {
      setCancellingId(null);
    }
  };

  // ======================================
  // LOAD BOOKINGS
  // ======================================

  useEffect(() => {
    const loadBookings = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/customer/bookings");

        setBookings(response.data.bookings || []);
      } catch (error) {
        console.error("Load bookings error:", error);

        setError(error.response?.data?.message || "Unable to load bookings");
      } finally {
        setLoading(false);
      }
    };

    loadBookings();
  }, []);

  // ======================================
  // LOADING
  // ======================================

  if (loading) {
    return (
      <main className="page-container bookings-page">
        <div className="loading-state">Loading your bookings...</div>
      </main>
    );
  }

  // ======================================
  // PAGE
  // ======================================

  return (
    <main className="page-container bookings-page">
      <div className="page-heading">
        <p className="eyebrow">YOUR TRAVEL</p>

        <h1>My Bookings</h1>

        <p>Manage your upcoming and previous journeys.</p>
      </div>

      {/* ============================== */}
      {/* ERROR */}
      {/* ============================== */}

      {error && <div className="error-message">{error}</div>}

      {/* ============================== */}
      {/* NO BOOKINGS */}
      {/* ============================== */}

      {!error && bookings.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">🎫</div>

          <h3>No bookings yet</h3>

          <p>Your confirmed trips will appear here.</p>

          <br />

          <Link to="/customer/search" className="primary-button">
            Search Trips
          </Link>
        </div>
      )}

      {/* ============================== */}
      {/* BOOKING LIST */}
      {/* ============================== */}

      {bookings.length > 0 && (
        <div className="booking-list">
          {bookings.map((booking) => (
            <article
              className="booking-card"
              key={booking.bookingId || booking._id || booking.bookingNumber}
            >
              {/* ---------------------- */}
              {/* HEADER */}
              {/* ---------------------- */}

              <div className="booking-card-top">
                <div>
                  <span>BOOKING</span>

                  <strong>{booking.bookingNumber}</strong>
                </div>

                <span
                  className={`status-badge ${
                    booking.status === "CONFIRMED"
                      ? "status-confirmed"
                      : booking.status === "CANCELLED"
                        ? "status-cancelled"
                        : "status-pending"
                  }`}
                >
                  {booking.status}
                </span>
              </div>

              {/* ---------------------- */}
              {/* ROUTE */}
              {/* ---------------------- */}

              <div className="booking-route">
                <div>
                  <span>FROM</span>

                  <strong>{booking.boardingStop}</strong>
                </div>

                <div className="booking-arrow">→</div>

                <div>
                  <span>TO</span>

                  <strong>{booking.droppingStop}</strong>
                </div>
              </div>

              {/* ---------------------- */}
              {/* DETAILS */}
              {/* ---------------------- */}

              <div className="booking-meta">
                <div>
                  <span>SEAT</span>

                  <strong>{booking.seatNumber}</strong>
                </div>

                <div>
                  <span>FARE</span>

                  <strong>₹{booking.fare}</strong>
                </div>

                <div>
                  <span>PAYMENT</span>

                  <strong>{booking.paymentStatus}</strong>
                </div>
              </div>

              {/* ---------------------- */}
              {/* DRIVER */}
              {/* ---------------------- */}

              {booking.driver && (
                <div className="booking-driver">
                  <div>
                    <span>DRIVER</span>

                    <strong>{booking.driver.name}</strong>
                  </div>

                  {booking.driver.phone && (
                    <a
                      href={`tel:${booking.driver.phone}`}
                      className="call-driver"
                    >
                      📞 Call
                    </a>
                  )}
                </div>
              )}
              {booking.status === "CONFIRMED" && (
                <div className="booking-actions">
                  <Link
                    to={`/customer/bookings/${booking.bookingId}`}
                    className="primary-button"
                  >
                    View Ticket
                  </Link>
                  <button
                    className="cancel-booking-button"
                    disabled={
                      cancellingId === (booking.bookingId || booking._id)
                    }
                    onClick={() =>
                      handleCancel(booking.bookingId || booking._id)
                    }
                  >
                    {cancellingId === (booking.bookingId || booking._id)
                      ? "Cancelling..."
                      : "Cancel Booking"}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* ============================== */}
      {/* BOOK MORE */}
      {/* ============================== */}

      {bookings.length > 0 && (
        <div className="book-more">
          <Link to="/customer/search" className="secondary-button">
            + Book Another Trip
          </Link>
        </div>
      )}
    </main>
  );
};

export default MyBookings;
