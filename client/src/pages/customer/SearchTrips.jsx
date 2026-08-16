import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import api from "../../api/axios";

const SearchTrips = () => {
  const navigate = useNavigate();

  const [stops, setStops] = useState([]);

  const [fromStop, setFromStop] = useState("");
  const [toStop, setToStop] = useState("");
  const [date, setDate] = useState("");

  const [trips, setTrips] = useState([]);

  const [loadingStops, setLoadingStops] = useState(true);
  const [loadingTrips, setLoadingTrips] = useState(false);

  const [error, setError] = useState("");

  // ======================================
  // LOAD AVAILABLE STOPS
  // ======================================

  useEffect(() => {
    const loadStops = async () => {
      try {
        /*
         * We need an API that returns the
         * available boarding/dropping stops.
         *
         * We'll create this endpoint in the
         * next backend step if it doesn't
         * already exist.
         */

        const response = await api.get("/routes/stops");

        setStops(response.data.stops || []);
      } catch (error) {
        console.error(error);

        setError("Unable to load stops");
      } finally {
        setLoadingStops(false);
      }
    };

    loadStops();
  }, []);

  // ======================================
  // SEARCH TRIPS
  // ======================================

  const handleSearch = async (event) => {
    event.preventDefault();

    setError("");
    setTrips([]);

    if (!fromStop || !toStop || !date) {
      setError("Please select From, To and Date");

      return;
    }

    if (fromStop === toStop) {
      setError("From and To stops cannot be the same");

      return;
    }

    try {
      setLoadingTrips(true);

      const response = await api.get("/customer/trips/search", {
        params: {
          fromStop,
          toStop,
          date,
        },
      });

      setTrips(response.data.trips || []);
    } catch (error) {
      console.error(error);

      setError(error.response?.data?.message || "Unable to search trips");
    } finally {
      setLoadingTrips(false);
    }
  };

  // ======================================
  // VIEW TRIP
  // ======================================

  const handleViewTrip = (trip) => {
    navigate(`/customer/trips/${trip.tripId}`, {
      state: {
        fromStop: trip.boardingStop.id,
        toStop: trip.droppingStop.id,
        date,
      },
    });
  };

  return (
    <main className="page-container search-page">
      <div className="page-heading">
        <p className="eyebrow">PLAN YOUR JOURNEY</p>

        <h1>Find your next trip</h1>

        <p>Choose your route and travel date to see available buses.</p>
      </div>

      <section className="search-card card">
        <form onSubmit={handleSearch} className="search-form">
          <div className="input-group">
            <label>From</label>

            <select
              value={fromStop}
              onChange={(event) => setFromStop(event.target.value)}
              disabled={loadingStops}
            >
              <option value="">Select boarding stop</option>

              {stops.map((stop) => (
                <option key={stop._id} value={stop.name}>
                  {stop.name}
                </option>
              ))}
            </select>
          </div>

          <div className="route-arrow">→</div>

          <div className="input-group">
            <label>To</label>

            <select
              value={toStop}
              onChange={(event) => setToStop(event.target.value)}
              disabled={loadingStops}
            >
              <option value="">Select dropping stop</option>

              {stops.map((stop) => (
                <option key={stop._id} value={stop.name}>
                  {stop.name}
                </option>
              ))}
            </select>
          </div>

          <div className="input-group">
            <label>Travel Date</label>

            <input
              type="date"
              value={date}
              min={new Date().toISOString().split("T")[0]}
              onChange={(event) => setDate(event.target.value)}
            />
          </div>

          <button
            type="submit"
            className="primary-button search-button"
            disabled={loadingTrips}
          >
            {loadingTrips ? "Searching..." : "Search Trips"}
          </button>
        </form>
      </section>

      {error && <div className="error-message search-message">{error}</div>}

      {loadingTrips && (
        <div className="loading-state">Searching available trips...</div>
      )}

      {!loadingTrips && trips.length === 0 && date && (
        <div className="empty-state">
          <div className="empty-icon">🚌</div>

          <h3>No trips found</h3>

          <p>Try another date or route.</p>
        </div>
      )}

      <section className="trip-results">
        {trips.map((trip) => (
          <article className="trip-card" key={trip.tripId}>
            <div className="trip-main">
              <div>
                <span className="trip-label">ROUTE</span>

                <h2>{trip.route.name}</h2>
              </div>

              <div className="trip-time">
                <strong>{trip.departureTime}</strong>

                <span>→</span>

                <strong>{trip.arrivalTime}</strong>
              </div>
            </div>

            <div className="trip-info">
              <span>
                📍 {trip.boardingStop.name}
                {" → "}
                {trip.droppingStop.name}
              </span>

              <span>🚌 {trip.vehicle.type}</span>

              <span>🚍 {trip.vehicle.vehicleNumber}</span>
            </div>

            <div className="trip-bottom">
              <div>
                <span className="fare-label">Fare</span>

                <strong className="fare">₹{trip.fare}</strong>
              </div>

              <button
                className="primary-button"
                onClick={() => handleViewTrip(trip)}
              >
                View Seats
              </button>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
};

export default SearchTrips;
