import { useEffect, useState } from "react";

import { Link } from "react-router-dom";

import api from "../../api/axios";

const AdminRoutes = () => {
  const [routes, setRoutes] = useState([]);

  const [stops, setStops] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);

  const [routeName, setRouteName] = useState("");

  const [selectedStops, setSelectedStops] = useState([]);

  const [saving, setSaving] = useState(false);

  // ==========================================
  // LOAD ROUTES + STOPS
  // ==========================================

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [routesResponse, stopsResponse] = await Promise.all([
        api.get("/routes"),

        api.get("/routes/stops"),
      ]);

      setRoutes(routesResponse.data.routes || []);

      setStops(stopsResponse.data.stops || []);
    } catch (error) {
      console.error("Load admin route data error:", error);

      setError(error.response?.data?.message || "Unable to load routes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // ==========================================
  // ADD / REMOVE STOP
  // ==========================================

  const toggleStop = (stopId) => {
    setSelectedStops((current) => {
      if (current.includes(stopId)) {
        return current.filter((id) => id !== stopId);
      }

      return [...current, stopId];
    });
  };

  // ==========================================
  // CREATE ROUTE
  // ==========================================

  const handleCreateRoute = async (event) => {
    event.preventDefault();

    if (!routeName.trim()) {
      setError("Please enter a route name");

      return;
    }

    if (selectedStops.length < 2) {
      setError("A route needs at least two stops");

      return;
    }

    try {
      setSaving(true);
      setError("");

      const routeStops = selectedStops.map((stopId) => {
        const stop = stops.find((item) => item._id === stopId);

        return {
          name: stop.name,
        };
      });

      await api.post("/routes", {
        name: routeName.trim(),
        stops: routeStops,
      });

      setRouteName("");

      setSelectedStops([]);

      setShowForm(false);

      await loadData();
    } catch (error) {
      console.error("Create route error:", error);

      setError(error.response?.data?.message || "Unable to create route");
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {
    return (
      <main className="page-container admin-routes-page">
        <div className="loading-state">Loading routes...</div>
      </main>
    );
  }

  return (
    <main className="page-container admin-routes-page">
      {/* ================================= */}
      {/* HEADER */}
      {/* ================================= */}

      <div className="admin-page-header">
        <div>
          <Link to="/admin" className="back-button">
            ← Admin Dashboard
          </Link>

          <p className="eyebrow">OPERATIONS</p>

          <h1>Routes & Stops</h1>

          <p>Manage the routes and stops used by your buses.</p>
        </div>

        <button
          className="primary-button"
          onClick={() => setShowForm((value) => !value)}
        >
          {showForm ? "Close" : "+ Create Route"}
        </button>
      </div>

      {/* ================================= */}
      {/* ERROR */}
      {/* ================================= */}

      {error && <div className="error-message">{error}</div>}

      {/* ================================= */}
      {/* CREATE ROUTE FORM */}
      {/* ================================= */}

      {showForm && (
        <section className="card route-form-card">
          <div className="section-title">
            <p className="eyebrow">NEW ROUTE</p>

            <h2>Create a route</h2>
          </div>

          <form onSubmit={handleCreateRoute}>
            <div className="input-group">
              <label>Route Name</label>

              <input
                type="text"
                placeholder="Example: Haridwar - Delhi"
                value={routeName}
                onChange={(event) => setRouteName(event.target.value)}
              />
            </div>

            <div className="route-stop-selection">
              <div>
                <h3>Select Stops</h3>

                <p>Select stops in the order of the route.</p>
              </div>

              {stops.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">📍</div>

                  <h3>No stops available</h3>

                  <p>Create stops first before creating a route.</p>
                </div>
              ) : (
                <div className="stop-selection-list">
                  {stops.map((stop, index) => {
                    const selected = selectedStops.includes(stop._id);

                    return (
                      <button
                        type="button"
                        key={stop._id}
                        className={`stop-option ${selected ? "selected" : ""}`}
                        onClick={() => toggleStop(stop._id)}
                      >
                        <span className="stop-number">
                          {selected
                            ? selectedStops.indexOf(stop._id) + 1
                            : index + 1}
                        </span>

                        <span className="stop-name">{stop.name}</span>

                        <span>{selected ? "✓" : "+"}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* SELECTED STOPS */}

            {selectedStops.length > 0 && (
              <div className="selected-stops-preview">
                <span>Route order:</span>

                {selectedStops.map((stopId, index) => {
                  const stop = stops.find((item) => item._id === stopId);

                  return (
                    <span key={stopId} className="selected-stop-chip">
                      {index + 1}. {stop?.name}
                    </span>
                  );
                })}
              </div>
            )}

            <div className="form-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setShowForm(false);
                  setSelectedStops([]);
                  setRouteName("");
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={saving || stops.length < 2}
              >
                {saving ? "Creating..." : "Create Route"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* ================================= */}
      {/* EXISTING ROUTES */}
      {/* ================================= */}

      <section className="admin-route-section">
        <div className="section-title">
          <p className="eyebrow">EXISTING ROUTES</p>

          <h2>Routes</h2>
        </div>

        {routes.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🗺️</div>

            <h3>No routes created</h3>

            <p>Create your first route to get started.</p>
          </div>
        ) : (
          <div className="admin-route-list">
            {routes.map((route) => (
              <article className="admin-route-card" key={route._id}>
                <div className="admin-route-icon">🗺️</div>

                <div className="admin-route-content">
                  <h3>{route.name}</h3>

                  <p>{route.stops?.length || 0} stops</p>
                </div>

                <div className="route-stops-preview">
                  {route.stops?.map((stop, index) => (
                    <span key={stop._id || index}>{stop.name || stop}</span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};

export default AdminRoutes;
