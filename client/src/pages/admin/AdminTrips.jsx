import { useEffect, useState } from "react";

import { Link } from "react-router-dom";

import api from "../../api/axios";

const AdminTrips = () => {
  const [trips, setTrips] = useState([]);

  const [routes, setRoutes] = useState([]);

  const [vehicles, setVehicles] = useState([]);

  const [drivers, setDrivers] = useState([]);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);

  const [editingTrip, setEditingTrip] = useState(null);

  const [form, setForm] = useState({
    route: "",
    vehicle: "",
    driver: "",
    date: "",
    departureTime: "",
    arrivalTime: "",
  });

  // ==========================================
  // LOAD DATA
  // ==========================================

  const loadData = async () => {
    try {
      setLoading(true);

      setError("");

      const [tripsResponse, routesResponse, vehiclesResponse, driversResponse] =
        await Promise.all([
          api.get("/trips"),

          api.get("/routes"),

          api.get("/vehicles"),

          api.get("/users/drivers"),
        ]);

      setTrips(tripsResponse.data.trips || []);

      setRoutes(routesResponse.data.routes || []);

      setVehicles(vehiclesResponse.data.vehicles || []);

      setDrivers(driversResponse.data.drivers || []);
    } catch (error) {
      console.error("Load trip data error:", error);

      setError(error.response?.data?.message || "Unable to load trip data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // ==========================================
  // INPUT CHANGE
  // ==========================================

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  // ==========================================
  // RESET FORM
  // ==========================================

  const resetForm = () => {
    setForm({
      route: "",
      vehicle: "",
      driver: "",
      date: "",
      departureTime: "",
      arrivalTime: "",
    });

    setEditingTrip(null);

    setShowForm(false);

    setError("");
  };

  // ==========================================
  // EDIT TRIP
  // ==========================================

  const handleEdit = (trip) => {
    setEditingTrip(trip);

    const tripDate = trip.date
      ? new Date(trip.date).toISOString().split("T")[0]
      : "";

    setForm({
      route: trip.route?._id || trip.route || "",

      vehicle: trip.vehicle?._id || trip.vehicle || "",

      driver: trip.driver?._id || trip.driver || "",

      date: tripDate,

      departureTime: trip.departureTime || "",

      arrivalTime: trip.arrivalTime || "",
    });

    setShowForm(true);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // ==========================================
  // CREATE / UPDATE TRIP
  // ==========================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");

    if (!form.route) {
      setError("Please select a route");

      return;
    }

    if (!form.vehicle) {
      setError("Please select a vehicle");

      return;
    }

    if (!form.driver) {
      setError("Please select a driver");

      return;
    }

    if (!form.date) {
      setError("Please select a date");

      return;
    }

    if (!form.departureTime) {
      setError("Please select departure time");

      return;
    }

    try {
      setSaving(true);

      const payload = {
        route: form.route,

        vehicle: form.vehicle,

        driver: form.driver,

        date: form.date,

        departureTime: form.departureTime,

        arrivalTime: form.arrivalTime || null,
      };

      if (editingTrip) {
        await api.put(`/trips/${editingTrip._id}`, payload);
      } else {
        await api.post("/trips", payload);
      }

      await loadData();

      resetForm();
    } catch (error) {
      console.error("Save trip error:", error);

      setError(error.response?.data?.message || "Unable to save trip");
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // CHANGE STATUS
  // ==========================================

  const handleStatusChange = async (trip, status) => {
    try {
      await api.patch(`/trips/${trip._id}/status`, {
        status,
      });

      await loadData();
    } catch (error) {
      console.error("Trip status error:", error);

      setError(error.response?.data?.message || "Unable to change trip status");
    }
  };

  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {
    return (
      <main className="page-container">
        <div className="loading-state">Loading trips...</div>
      </main>
    );
  }

  return (
    <main className="page-container admin-trips-page">
      {/* ================================= */}
      {/* HEADER */}
      {/* ================================= */}

      <div className="admin-page-header">
        <div>
          <Link to="/admin" className="back-button">
            ← Admin Dashboard
          </Link>

          <p className="eyebrow">OPERATIONS</p>

          <h1>Trips</h1>

          <p>Schedule routes, vehicles and drivers.</p>
        </div>

        <button
          className="primary-button"
          onClick={() => {
            if (showForm) {
              resetForm();
            } else {
              setShowForm(true);
            }
          }}
        >
          {showForm ? "Close" : "+ Create Trip"}
        </button>
      </div>

      {/* ================================= */}
      {/* ERROR */}
      {/* ================================= */}

      {error && <div className="error-message">{error}</div>}

      {/* ================================= */}
      {/* CREATE / EDIT FORM */}
      {/* ================================= */}

      {showForm && (
        <section className="card trip-form-card">
          <div className="section-title">
            <p className="eyebrow">{editingTrip ? "EDIT TRIP" : "NEW TRIP"}</p>

            <h2>{editingTrip ? "Update trip" : "Schedule a trip"}</h2>
          </div>

          <form onSubmit={handleSubmit} className="trip-form">
            {/* ROUTE */}

            <div className="input-group">
              <label>Route</label>

              <select name="route" value={form.route} onChange={handleChange}>
                <option value="">Select route</option>

                {routes.map((route) => (
                  <option key={route._id} value={route._id}>
                    {route.name}
                  </option>
                ))}
              </select>
            </div>

            {/* VEHICLE */}

            <div className="input-group">
              <label>Vehicle</label>

              <select
                name="vehicle"
                value={form.vehicle}
                onChange={handleChange}
              >
                <option value="">Select vehicle</option>

                {vehicles
                  .filter((vehicle) => vehicle.status === "ACTIVE")
                  .map((vehicle) => (
                    <option key={vehicle._id} value={vehicle._id}>
                      {vehicle.vehicleNumber}
                      {" — "}
                      {vehicle.type}
                      {" · "}
                      {vehicle.totalSeats}
                      {" seats"}
                    </option>
                  ))}
              </select>
            </div>

            {/* DRIVER */}

            <div className="input-group">
              <label>Driver</label>

              <select name="driver" value={form.driver} onChange={handleChange}>
                <option value="">Select driver</option>

                {drivers
                  .filter((driver) => driver.status === "ACTIVE")
                  .map((driver) => (
                    <option key={driver._id} value={driver._id}>
                      {driver.name}
                      {" — "}
                      {driver.phone}
                    </option>
                  ))}
              </select>
            </div>

            {/* DATE */}

            <div className="input-group">
              <label>Date</label>

              <input
                name="date"
                type="date"
                value={form.date}
                onChange={handleChange}
                min={new Date().toISOString().split("T")[0]}
              />
            </div>

            {/* DEPARTURE */}

            <div className="input-group">
              <label>Departure Time</label>

              <input
                name="departureTime"
                type="time"
                value={form.departureTime}
                onChange={handleChange}
              />
            </div>

            {/* ARRIVAL */}

            <div className="input-group">
              <label>Arrival Time</label>

              <input
                name="arrivalTime"
                type="time"
                value={form.arrivalTime}
                onChange={handleChange}
              />
            </div>

            {/* ACTIONS */}

            <div className="form-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={resetForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingTrip
                    ? "Update Trip"
                    : "Create Trip"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* ================================= */}
      {/* TRIP LIST */}
      {/* ================================= */}

      <section className="trip-section">
        <div className="section-title">
          <p className="eyebrow">SCHEDULE</p>

          <h2>All Trips</h2>
        </div>

        {trips.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📅</div>

            <h3>No trips scheduled</h3>

            <p>Create a trip to make it available for operations.</p>
          </div>
        ) : (
          <div className="trip-list">
            {trips.map((trip) => (
              <article className="admin-trip-card" key={trip._id}>
                {/* HEADER */}

                <div className="admin-trip-header">
                  <div>
                    <span className="trip-label">ROUTE</span>

                    <h3>{trip.route?.name}</h3>
                  </div>

                  <span
                    className={`trip-status-badge trip-status-${trip.status?.toLowerCase()}`}
                  >
                    {trip.status}
                  </span>
                </div>

                {/* MAIN */}

                <div className="admin-trip-main">
                  <div className="trip-time-block">
                    <span>DEPARTURE</span>

                    <strong>{trip.departureTime}</strong>
                  </div>

                  <div className="trip-arrow">→</div>

                  <div className="trip-time-block">
                    <span>ARRIVAL</span>

                    <strong>{trip.arrivalTime || "--"}</strong>
                  </div>
                </div>

                {/* DETAILS */}

                <div className="admin-trip-details">
                  <div>
                    <span>DATE</span>

                    <strong>{new Date(trip.date).toLocaleDateString()}</strong>
                  </div>

                  <div>
                    <span>VEHICLE</span>

                    <strong>{trip.vehicle?.vehicleNumber}</strong>
                  </div>

                  <div>
                    <span>DRIVER</span>

                    <strong>{trip.driver?.name}</strong>
                  </div>
                </div>

                {/* ACTIONS */}

                <div className="admin-trip-actions">
                  <button
                    className="secondary-button"
                    onClick={() => handleEdit(trip)}
                  >
                    Edit
                  </button>

                  {trip.status === "DRAFT" && (
                    <button
                      className="primary-button"
                      onClick={() => handleStatusChange(trip, "SCHEDULED")}
                    >
                      Schedule
                    </button>
                  )}

                  {trip.status === "SCHEDULED" && (
                    <button
                      className="cancel-booking-button"
                      onClick={() => handleStatusChange(trip, "CANCELLED")}
                    >
                      Cancel Trip
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};

export default AdminTrips;
