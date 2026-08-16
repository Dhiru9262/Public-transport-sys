import { useEffect, useState } from "react";

import { Link, useNavigate, useParams } from "react-router-dom";

import api from "../../api/axios";
import { QRCodeCanvas } from "qrcode.react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { useRef } from "react";

const BookingDetails = () => {
  const ticketRef = useRef(null);
  const { bookingId } = useParams();

  const navigate = useNavigate();

  const [booking, setBooking] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [cancelling, setCancelling] = useState(false);

  // ======================================
  // LOAD BOOKING
  // ======================================

  useEffect(() => {
    const loadBooking = async () => {
      try {
        setLoading(true);

        setError("");

        const response = await api.get(`/customer/bookings/${bookingId}`);

        setBooking(response.data.booking);
      } catch (error) {
        console.error("Load booking error:", error);

        setError(error.response?.data?.message || "Unable to load booking");
      } finally {
        setLoading(false);
      }
    };

    loadBooking();
  }, [bookingId]);

  // ======================================
  // CANCEL BOOKING
  // ======================================

  const handleCancel = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this booking? The payment will be refunded.",
    );

    if (!confirmed) {
      return;
    }

    try {
      setCancelling(true);

      const response = await api.patch(`/bookings/${bookingId}/cancel`);

      alert(response.data.message);

      // Reload booking
      const bookingResponse = await api.get(`/customer/bookings/${bookingId}`);

      setBooking(bookingResponse.data.booking);
    } catch (error) {
      console.error("Cancel booking error:", error);

      alert(error.response?.data?.message || "Unable to cancel booking");
    } finally {
      setCancelling(false);
    }
  };

  // ======================================
  // LOADING
  // ======================================

  if (loading) {
    return (
      <main className="page-container">
        <div className="loading-state">Loading booking...</div>
      </main>
    );
  }

  // ======================================
  // ERROR
  // ======================================

  if (error || !booking) {
    return (
      <main className="page-container">
        <div className="error-message">{error || "Booking not found"}</div>

        <Link to="/customer/bookings" className="secondary-button">
          Back to My Bookings
        </Link>
      </main>
    );
  }

  const handleDownload = async () => {
    if (!ticketRef.current) return;

    const canvas = await html2canvas(ticketRef.current, {
      scale: 2,
      useCORS: true,
    });

    const imageData = canvas.toDataURL("image/png");

    const pdf = new jsPDF("p", "mm", "a4");

    const pdfWidth = 190;
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

    pdf.addImage(imageData, "PNG", 10, 10, pdfWidth, pdfHeight);

    pdf.save(`${booking.bookingNumber || "transport-ticket"}.pdf`);
  };

  // ======================================
  // PAGE
  // ======================================

  return (
    <div ref={ticketRef} className="ticket">
      <main className="page-container booking-details-page">
        {/* ================================== */}
        {/* HEADER */}
        {/* ================================== */}

        <div className="page-heading">
          <p className="eyebrow">YOUR TICKET</p>

          <h1>Booking Details</h1>

          <p>Your complete journey information.</p>
        </div>

        {/* ================================== */}
        {/* TICKET */}
        {/* ================================== */}

        <section className="ticket booking-detail-ticket">
          {/* ------------------------------- */}
          {/* TOP */}
          {/* ------------------------------- */}

          <div className="ticket-top">
            <div>
              <span>BOOKING NUMBER</span>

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

          {/* pasanger */}
          <div className="ticket-passenger">
            <div>
              <span>PASSENGER</span>

              <strong>
                {booking.passengerName || booking.customer?.name || "-"}
              </strong>
            </div>

            <div>
              <span>PHONE</span>

              <strong>
                {booking.passengerPhone || booking.customer?.phone || "-"}
              </strong>
            </div>
          </div>

          {/* vehicale detail */}
          <div className="ticket-vehicle">
            <div>
              <span>VEHICLE</span>

              <strong>{booking.vehicle?.vehicleNumber || "-"}</strong>
            </div>

            <div>
              <span>TYPE</span>

              <strong>{booking.vehicle?.type || "-"}</strong>
            </div>
          </div>

          {/* ------------------------------- */}
          {/* ROUTE */}
          {/* ------------------------------- */}

          <div className="ticket-route">
            <div>
              <span>BOARDING</span>

              <strong>{booking.boardingStop || "-"}</strong>
            </div>

            <div className="route-line">
              <span />
              <div>→</div>
              <span />
            </div>

            <div className="ticket-destination">
              <span>DROPPING</span>

              <strong>{booking.droppingStop || "-"}</strong>
            </div>
          </div>

          {/* ------------------------------- */}
          {/* ROUTE NAME */}
          {/* ------------------------------- */}

          <div className="booking-detail-route-name">
            <span>ROUTE</span>

            <strong>{booking.route?.name || "-"}</strong>
          </div>

          {/* ------------------------------- */}
          {/* JOURNEY DETAILS */}
          {/* ------------------------------- */}

          <div className="ticket-details">
            <div>
              <span>DATE</span>

              <strong>
                {booking.trip?.date
                  ? new Date(booking.trip.date).toLocaleDateString()
                  : "-"}
              </strong>
            </div>

            <div>
              <span>DEPARTURE</span>

              <strong>{booking.trip?.departureTime || "-"}</strong>
            </div>

            <div>
              <span>ARRIVAL</span>

              <strong>{booking.trip?.arrivalTime || "-"}</strong>
            </div>

            <div>
              <span>SEAT</span>

              <strong>{booking.seatNumber}</strong>
            </div>
          </div>

          {/* ------------------------------- */}
          {/* PAYMENT */}
          {/* ------------------------------- */}

          <div className="ticket-payment">
            <div>
              <span>FARE</span>

              <strong>₹{booking.fare}</strong>
            </div>

            <div>
              <span>PAYMENT</span>

              <strong>{booking.paymentStatus}</strong>
            </div>
          </div>

          {/* qr section */}
          <div className="ticket-qr">
            <QRCodeCanvas value={booking.bookingNumber} size={160} level="H" />

            <p>Scan to verify booking</p>
          </div>

          {/* ------------------------------- */}
          {/* DRIVER */}
          {/* ------------------------------- */}

          {booking.driver && (
            <>
              <div className="ticket-divider">
                <span />
                <span />
              </div>

              <div className="ticket-driver">
                <div>
                  <span>DRIVER</span>

                  <strong>{booking.driver.name}</strong>

                  {booking.driver.phone && (
                    <small>{booking.driver.phone}</small>
                  )}
                </div>

                {booking.driver.phone && (
                  <a
                    href={`tel:${booking.driver.phone}`}
                    className="call-driver"
                  >
                    📞 Call Driver
                  </a>
                )}
              </div>
            </>
          )}
        </section>

        {/* ================================== */}
        {/* ACTIONS */}
        {/* ================================== */}

        <div className="booking-detail-actions">
          {booking.status === "CONFIRMED" && (
            <button
              className="cancel-booking-button"
              disabled={cancelling}
              onClick={handleCancel}
            >
              {cancelling ? "Cancelling..." : "Cancel Booking"}
            </button>
          )}

          <Link to="/customer/bookings" className="secondary-button">
            Back to My Bookings
          </Link>

          <Link to="/customer/search" className="primary-button">
            Book Another Trip
          </Link>
          <button className="primary-button" onClick={handleDownload}>
            Download Ticket
          </button>
          {/* <button className="secondary-button" onClick={() => window.print()}>
            Print Ticket
          </button> */}
        </div>
      </main>
    </div>
  );
};

export default BookingDetails;
