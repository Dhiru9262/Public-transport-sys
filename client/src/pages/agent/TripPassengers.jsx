import { useEffect, useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import api from "../../api/axios";

const TripPassengers = () => {
  const { tripId } = useParams();

  const navigate = useNavigate();

  const [trip, setTrip] = useState(null);

  const [passengers, setPassengers] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  useEffect(() => {
    const loadPassengers = async () => {
      try {
        const response = await api.get(`/driver/trips/${tripId}/passengers`);

        setTrip(response.data.trip);

        setPassengers(response.data.passengers || []);
      } catch (error) {
        console.error(error);

        setError(error.response?.data?.message || "Unable to load passengers");
      } finally {
        setLoading(false);
      }
    };

    loadPassengers();
  }, [tripId]);

  if (loading) {
    return <div>Loading passengers...</div>;
  }

  if (error) {
    return (
      <div>
        <p>{error}</p>

        <button onClick={() => navigate("/agent/trips")}>
          Back to My Trips
        </button>
      </div>
    );
  }

  return (
    <main className="page-container passengers-page">
      <button className="back-button" onClick={() => navigate("/agent/trips")}>
        ← Back to my trips
      </button>

      {trip && (
        <section className="passenger-trip-header card">
          <div>
            <p className="eyebrow">PASSENGER MANIFEST</p>

            <h1>{trip.route.name}</h1>

            <p>
              {new Date(trip.date).toLocaleDateString()}
              {" · "}
              {trip.departureTime}
            </p>
          </div>

          <div className="passenger-count">
            <strong>{passengers.length}</strong>

            <span>Passengers</span>
          </div>
        </section>
      )}

      {error && <div className="error-message">{error}</div>}

      {passengers.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">👥</div>

          <h3>No confirmed passengers</h3>

          <p>Passengers will appear here after successful booking.</p>
        </div>
      ) : (
        <section className="passenger-list">
          {passengers.map((booking) => (
            <article className="passenger-card" key={booking.bookingNumber}>
              <div className="passenger-seat">
                <span>SEAT</span>

                <strong>{booking.seatNumber}</strong>
              </div>

              <div className="passenger-main">
                <h3>{booking.passenger.name}</h3>

                <p>Booking: {booking.bookingNumber}</p>

                <p>
                  {booking.boardingStop}
                  {" → "}
                  {booking.droppingStop}
                </p>
              </div>

              <div className="passenger-contact">
                <a
                  href={`tel:${booking.passenger.phone}`}
                  className="passenger-phone"
                >
                  📞 {booking.passenger.phone}
                </a>

                <a
                  href={`mailto:${booking.passenger.email}`}
                  className="passenger-email"
                >
                  {booking.passenger.email}
                </a>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
};

export default TripPassengers;
