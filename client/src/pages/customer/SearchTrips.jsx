import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import api from "../../api/axios";

const SearchTrips = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // ======================================
  // DASHBOARD SEARCH STATE
  // ======================================

  const dashboardSearch = location.state || {};

  const [stops, setStops] = useState([]);

  const [fromStop, setFromStop] = useState(dashboardSearch.fromStop || "");

  const [toStop, setToStop] = useState(dashboardSearch.toStop || "");

  const [date, setDate] = useState(dashboardSearch.date || "");

  const [trips, setTrips] = useState(
    dashboardSearch.searched ? dashboardSearch.trips || [] : [],
  );

  const [loadingStops, setLoadingStops] = useState(true);

  const [loadingTrips, setLoadingTrips] = useState(false);

  const [error, setError] = useState("");

  // ======================================
  // LOAD AVAILABLE STOPS
  // ======================================

  useEffect(() => {
    const loadStops = async () => {
      try {
        setLoadingStops(true);
        setError("");

        const response = await api.get("/routes/stops");

        setStops(response.data.stops || []);
      } catch (error) {
        console.error("Load stops error:", error);

        setError(error.response?.data?.message || "Unable to load stops");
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

      /*
       * Keep the URL state synchronized.
       *
       * This allows the page to remain consistent
       * when navigating through the search flow.
       */

      navigate("/customer/search", {
        replace: true,
        state: {
          fromStop,
          toStop,
          date,
          trips: response.data.trips || [],
          searched: true,
        },
      });
    } catch (error) {
      console.error("Search trips error:", error);

      setError(error.response?.data?.message || "Unable to search trips");
    } finally {
      setLoadingTrips(false);
    }
  };

  // ======================================
  // SWAP STOPS
  // ======================================

  const handleSwapStops = () => {
    setFromStop(toStop);
    setToStop(fromStop);
  };

  // ======================================
  // VIEW TRIP
  // ======================================

  const handleViewTrip = (trip) => {
    const from = trip.boardingStop?.id;

    const to = trip.droppingStop?.id;

    if (!trip?.tripId || !from || !to) {
      setError("Unable to open this trip. Trip information is incomplete.");

      return;
    }

    navigate(
      `/customer/trips/${trip.tripId}?from=${encodeURIComponent(
        from,
      )}&to=${encodeURIComponent(to)}&date=${encodeURIComponent(date)}`,
      {
        state: {
          fromStop: from,
          toStop: to,
          date,
        },
      },
    );
  };

  const today = new Date().toISOString().split("T")[0];

  return (
    <main className="page-container search-page">
      {/* ======================================
          PAGE HEADER
          ====================================== */}

      <div className="page-heading search-page-heading">
        <p className="eyebrow">PLAN YOUR JOURNEY</p>

        <h1>Find your next trip</h1>

        <p>Choose your route and travel date to see available buses.</p>
      </div>

      {/* ======================================
          SEARCH CARD
          ====================================== */}

      <section className="search-card card">
        <form onSubmit={handleSearch} className="search-form">
          {/* FROM */}

          <div className="input-group">
            <label htmlFor="from-stop">From</label>

            <select
              id="from-stop"
              value={fromStop}
              onChange={(event) => setFromStop(event.target.value)}
              disabled={loadingStops}
            >
              <option value="">
                {loadingStops ? "Loading stops..." : "Select boarding stop"}
              </option>

              {stops.map((stop) => (
                <option key={stop._id} value={stop.name}>
                  {stop.name}
                </option>
              ))}
            </select>
          </div>

          {/* SWAP */}

          <button
            type="button"
            className="route-arrow-button"
            onClick={handleSwapStops}
            disabled={!fromStop && !toStop}
            aria-label="Swap stops"
          >
            ⇄
          </button>

          {/* TO */}

          <div className="input-group">
            <label htmlFor="to-stop">To</label>

            <select
              id="to-stop"
              value={toStop}
              onChange={(event) => setToStop(event.target.value)}
              disabled={loadingStops}
            >
              <option value="">
                {loadingStops ? "Loading stops..." : "Select dropping stop"}
              </option>

              {stops.map((stop) => (
                <option key={stop._id} value={stop.name}>
                  {stop.name}
                </option>
              ))}
            </select>
          </div>

          {/* DATE */}

          <div className="input-group">
            <label htmlFor="travel-date">Travel Date</label>

            <input
              id="travel-date"
              type="date"
              value={date}
              min={today}
              onChange={(event) => setDate(event.target.value)}
            />
          </div>

          {/* SEARCH */}

          <button
            type="submit"
            className="primary-button search-button"
            disabled={loadingTrips}
          >
            {loadingTrips ? "Searching..." : "Search Trips"}
          </button>
        </form>
      </section>

      {/* ======================================
          ERROR
          ====================================== */}

      {error && <div className="error-message search-message">{error}</div>}

      {/* ======================================
          LOADING
          ====================================== */}

      {loadingTrips && (
        <div className="loading-state">Searching available trips...</div>
      )}

      {/* ======================================
          NO RESULTS
          ====================================== */}

      {!loadingTrips &&
        trips.length === 0 &&
        date &&
        dashboardSearch.searched && (
          <div className="empty-state">
            <div className="empty-icon">🚌</div>

            <h3>No trips found</h3>

            <p>Try another date or route.</p>
          </div>
        )}

      {/* ======================================
          RESULTS
          ====================================== */}

      {!loadingTrips && trips.length > 0 && (
        <section className="trip-results">
          <div className="results-heading">
            <div>
              <p className="eyebrow">AVAILABLE TRIPS</p>

              <h2>
                {trips.length} {trips.length === 1 ? "trip" : "trips"} found
              </h2>
            </div>

            <span className="results-route">
              {fromStop} → {toStop}
            </span>
          </div>

          {trips.map((trip) => (
            <article className="trip-card" key={trip.tripId}>
              {/* ROUTE + TIME */}

              <div className="trip-main">
                <div>
                  <span className="trip-label">ROUTE</span>

                  <h2>{trip.route?.name || "Bus Trip"}</h2>
                </div>

                <div className="trip-time">
                  <strong>{trip.departureTime || "-"}</strong>

                  <span>→</span>

                  <strong>{trip.arrivalTime || "-"}</strong>
                </div>
              </div>

              {/* INFORMATION */}

              <div className="trip-info">
                <span>
                  📍 {trip.boardingStop?.name || fromStop}
                  {" → "}
                  {trip.droppingStop?.name || toStop}
                </span>

                <span>🚌 {trip.vehicle?.type || "-"}</span>

                <span>🚍 {trip.vehicle?.vehicleNumber || "-"}</span>
              </div>

              {/* BOTTOM */}

              <div className="trip-bottom">
                <div>
                  <span className="fare-label">Fare</span>

                  <strong className="fare">₹{trip.fare}</strong>
                </div>

                <button
                  type="button"
                  className="primary-button"
                  onClick={() => handleViewTrip(trip)}
                >
                  View Seats
                  <span> →</span>
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
};

export default SearchTrips;
