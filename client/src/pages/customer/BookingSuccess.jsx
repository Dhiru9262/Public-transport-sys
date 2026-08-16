import { Link, useLocation } from "react-router-dom";

const BookingSuccess = () => {
  const location = useLocation();

  const booking = location.state?.booking;

  if (!booking) {
    return (
      <main className="page-container success-page">
        <div className="card empty-state">
          <div className="success-check">✓</div>

          <h2>Booking completed</h2>

          <p>Your booking was successful.</p>

          <Link to="/customer/bookings" className="primary-button">
            View My Bookings
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="page-container success-page">
      <div className="success-heading">
        <div className="success-check">✓</div>

        <p className="eyebrow">PAYMENT SUCCESSFUL</p>

        <h1>Booking Confirmed</h1>

        <p>Your seat has been successfully booked.</p>
      </div>

      {/* ============================== */}
      {/* TICKET */}
      {/* ============================== */}

      <section className="ticket">
        <div className="ticket-top">
          <div>
            <span>BOOKING NUMBER</span>

            <strong>{booking.bookingNumber}</strong>
          </div>

          <span className="status-badge status-confirmed">CONFIRMED</span>
        </div>

        <div className="ticket-route">
          <div>
            <span>BOARDING</span>

            <strong>{booking.boardingStop}</strong>
          </div>

          <div className="route-line">
            <span />
            <div>→</div>
            <span />
          </div>

          <div className="ticket-destination">
            <span>DROPPING</span>

            <strong>{booking.droppingStop}</strong>
          </div>
        </div>

        <div className="ticket-details">
          <div>
            <span>DATE</span>

            <strong>
              {booking.date ? new Date(booking.date).toLocaleDateString() : "-"}
            </strong>
          </div>

          <div>
            <span>DEPARTURE</span>

            <strong>{booking.departureTime || "-"}</strong>
          </div>

          <div>
            <span>SEAT</span>

            <strong>{booking.seatNumber}</strong>
          </div>

          <div>
            <span>FARE</span>

            <strong>₹{booking.fare}</strong>
          </div>
        </div>

        <div className="ticket-divider">
          <span />
          <span />
        </div>

        {/* ============================== */}
        {/* DRIVER */}
        {/* ============================== */}

        <div className="ticket-driver">
          <div>
            <span>DRIVER</span>

            <strong>{booking.driver?.name || "Assigned driver"}</strong>
          </div>

          {booking.driver?.phone && (
            <a href={`tel:${booking.driver.phone}`} className="call-driver">
              📞 Call Driver
            </a>
          )}
        </div>

        <div className="ticket-payment">
          <span>PAYMENT STATUS</span>

          <strong>{booking.paymentStatus || "PAID"}</strong>
        </div>
      </section>

      {/* ============================== */}
      {/* ACTIONS */}
      {/* ============================== */}

      <div className="success-actions">
        <Link to="/customer/bookings" className="primary-button">
          View My Bookings
        </Link>

        <Link to="/customer/search" className="secondary-button">
          Book Another Trip
        </Link>
      </div>
    </main>
  );
};

export default BookingSuccess;
