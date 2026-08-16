import { useState } from "react";

import { useLocation, useNavigate, useParams } from "react-router-dom";

import api from "../../api/axios";

const Payment = () => {
  const { tripId } = useParams();

  const location = useLocation();

  const navigate = useNavigate();

  const { lock, trip, fromStop, toStop, selectedSeat } = location.state || {};

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  // ======================================
  // START PAYMENT
  // ======================================

  const handlePayment = async () => {
    try {
      setLoading(true);
      setError("");

      if (!lock?.id) {
        setError("Seat lock is missing or expired.");

        return;
      }

      // --------------------------------
      // Create Razorpay Order
      // --------------------------------

      const response = await api.post("/payments/order", {
        lockId: lock.id,
      });

      const payment = response.data.payment;

      if (!payment?.razorpayOrderId) {
        throw new Error("Payment order was not created");
      }

      // --------------------------------
      // Make sure Razorpay is loaded
      // --------------------------------

      if (!window.Razorpay) {
        throw new Error("Razorpay Checkout is not loaded");
      }

      // --------------------------------
      // Razorpay Checkout
      // --------------------------------

      const options = {
        key: payment.razorpayKeyId,

        amount: payment.amount * 100,

        currency: payment.currency,

        name: "Public Transport System",

        description: "Bus Ticket Booking",

        order_id: payment.razorpayOrderId,

        handler: async function (razorpayResponse) {
          try {
            setLoading(true);

            // ------------------------
            // Verify payment on server
            // ------------------------

            const verifyResponse = await api.post("/payments/verify", {
              lockId: lock.id,

              razorpayPaymentId: razorpayResponse.razorpay_payment_id,

              razorpayOrderId: razorpayResponse.razorpay_order_id,

              razorpaySignature: razorpayResponse.razorpay_signature,
            });

            console.log("VERIFY RESPONSE:", verifyResponse.data);

            const booking = verifyResponse.data?.booking;

            if (!booking) {
              console.error(
                "Booking missing from payment verification response:",
                verifyResponse.data,
              );

              throw new Error(
                verifyResponse.data?.message ||
                  "Payment succeeded, but booking details were not returned.",
              );
            }

            const bookingId = booking.id || booking._id;

            if (!bookingId) {
              throw new Error(
                "Booking ID is missing from verification response.",
              );
            }

            navigate(`/customer/booking-success/${bookingId}`, {
              state: {
                booking,
              },
            });
          } catch (error) {
            console.error(error);

            setError(
              error.response?.data?.message || "Payment verification failed",
            );
          } finally {
            setLoading(false);
          }
        },

        modal: {
          ondismiss: function () {
            setLoading(false);
          },
        },

        theme: {
          color: "#2563eb",
        },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", function (response) {
        console.error("Payment failed:", response.error);

        setError(response.error?.description || "Payment failed");

        setLoading(false);
      });

      razorpay.open();
    } catch (error) {
      console.error("Payment error:", error);

      setError(
        error.response?.data?.message ||
          error.message ||
          "Unable to start payment",
      );

      setLoading(false);
    }
  };

  // ======================================
  // MISSING PAYMENT INFORMATION
  // ======================================

  if (!lock || !trip) {
    return (
      <div>
        <h2>Payment information unavailable</h2>

        <p>Please select your seat again.</p>

        <button onClick={() => navigate("/customer/search")}>
          Back to Search
        </button>
      </div>
    );
  }

  return (
    <div>
      <h1>Confirm & Pay</h1>

      {/* ============================= */}
      {/* TRIP */}
      {/* ============================= */}

      <h2>{trip.route.name}</h2>

      <p>
        {trip.boardingStop.name}
        {" → "}
        {trip.droppingStop.name}
      </p>

      <p>Date: {new Date(trip.date).toLocaleDateString()}</p>

      <p>Departure: {trip.departureTime}</p>

      {/* ============================= */}
      {/* SEAT */}
      {/* ============================= */}

      <p>
        Seat: <strong>{selectedSeat}</strong>
      </p>

      {/* ============================= */}
      {/* FARE */}
      {/* ============================= */}

      <h2>₹{trip.fare}</h2>

      <p>Your seat is temporarily reserved.</p>

      <p>Lock expires at: {new Date(lock.expiresAt).toLocaleTimeString()}</p>

      {/* ============================= */}
      {/* ERROR */}
      {/* ============================= */}

      {error && <p>{error}</p>}

      {/* ============================= */}
      {/* PAY */}
      {/* ============================= */}

      <button onClick={handlePayment} disabled={loading}>
        {loading ? "Processing..." : `Pay ₹${trip.fare}`}
      </button>
    </div>
  );
};

export default Payment;
