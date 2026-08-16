import { useEffect, useState } from "react";

import { useLocation, useNavigate, useParams } from "react-router-dom";

import api from "../../api/axios";

const SeatLock = () => {
  const { tripId } = useParams();

  const location = useLocation();

  const navigate = useNavigate();

  const { fromStop, toStop, selectedSeat, trip } = location.state || {};

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [lock, setLock] = useState(null);

  // ======================================
  // CREATE LOCK
  // ======================================

  useEffect(() => {
    const createLock = async () => {
      try {
        if (!fromStop || !toStop || !selectedSeat) {
          setError("Seat selection information is missing");

          return;
        }

        const response = await api.post("/seat-locks", {
          tripId,

          boardingStop: fromStop,

          droppingStop: toStop,

          seatNumber: selectedSeat,
        });

        setLock(response.data.lock);
      } catch (error) {
        console.error(error);

        setError(error.response?.data?.message || "Unable to lock seat");
      } finally {
        setLoading(false);
      }
    };

    createLock();
  }, [tripId, fromStop, toStop, selectedSeat]);

  // ======================================
  // CONTINUE TO PAYMENT
  // ======================================

  const handlePayment = () => {
    navigate(`/customer/payment/${tripId}`, {
      state: {
        lock,
        trip,
        fromStop,
        toStop,
        selectedSeat,
      },
    });
  };

  if (loading) {
    return <div>Reserving your seat...</div>;
  }

  if (error) {
    return (
      <div>
        <h2>Unable to reserve seat</h2>

        <p>{error}</p>

        <button onClick={() => navigate(-1)}>Go Back</button>
      </div>
    );
  }

  if (!lock) {
    return null;
  }

  return (
    <div>
      <h1>Seat Reserved</h1>

      <p>Seat: {lock.seatNumber}</p>

      <p>
        Journey: {trip?.boardingStop?.name}
        {" → "}
        {trip?.droppingStop?.name}
      </p>

      <p>Your seat is temporarily reserved while you complete payment.</p>

      <p>Lock expires at:</p>

      <p>{new Date(lock.expiresAt).toLocaleTimeString()}</p>

      <button onClick={handlePayment}>Continue to Payment</button>
    </div>
  );
};

export default SeatLock;
