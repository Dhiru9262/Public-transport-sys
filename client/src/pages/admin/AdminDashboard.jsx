import { Link } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";

const AdminDashboard = () => {
  const { user } = useAuth();

  return (
    <main className="page-container admin-dashboard">
      {/* ================================= */}
      {/* HEADER */}
      {/* ================================= */}

      <section className="admin-hero">
        <div>
          <p className="eyebrow">ADMIN PORTAL</p>

          <h1>
            Welcome back,
            {` ${user?.name?.split(" ")[0]}`}
          </h1>

          <p>
            Manage routes, vehicles, drivers, trips and bookings from one place.
          </p>
        </div>

        <div className="admin-avatar">
          {user?.name?.charAt(0)?.toUpperCase()}
        </div>
      </section>

      {/* ================================= */}
      {/* MANAGEMENT */}
      {/* ================================= */}

      <section className="admin-section">
        <div className="section-title">
          <p className="eyebrow">MANAGEMENT</p>

          <h2>Operations</h2>
        </div>

        <div className="admin-grid">
          {/* ROUTES */}

          <Link to="/admin/routes" className="admin-card">
            <div className="admin-card-icon">🗺️</div>

            <div>
              <h3>Routes & Stops</h3>

              <p>Manage routes, boarding stops and dropping stops.</p>
            </div>

            <span>→</span>
          </Link>

          {/* VEHICLES */}

          <Link to="/admin/vehicles" className="admin-card">
            <div className="admin-card-icon">🚌</div>

            <div>
              <h3>Vehicles</h3>

              <p>Add and manage buses and their seat layouts.</p>
            </div>

            <span>→</span>
          </Link>

          {/* DRIVERS */}

          <Link to="/admin/drivers" className="admin-card">
            <div className="admin-card-icon">👨‍✈️</div>

            <div>
              <h3>Drivers</h3>

              <p>View drivers and manage their assignments.</p>
            </div>

            <span>→</span>
          </Link>

          {/* TRIPS */}

          <Link to="/admin/trips" className="admin-card">
            <div className="admin-card-icon">📅</div>

            <div>
              <h3>Trips</h3>

              <p>Schedule trips and assign vehicles and drivers.</p>
            </div>

            <span>→</span>
          </Link>

          {/* BOOKINGS */}

          <Link to="/admin/bookings" className="admin-card">
            <div className="admin-card-icon">🎫</div>

            <div>
              <h3>Bookings</h3>

              <p>View and monitor all customer bookings.</p>
            </div>

            <span>→</span>
          </Link>
        </div>
      </section>

      {/* ================================= */}
      {/* QUICK INFO */}
      {/* ================================= */}

      <section className="admin-info-grid">
        <div className="card">
          <span className="info-label">ACCESS LEVEL</span>

          <h3>Administrator</h3>

          <p>You have access to the transport management system.</p>
        </div>

        <div className="card">
          <span className="info-label">SYSTEM</span>

          <h3>Transport Operations</h3>

          <p>Manage the complete journey from route creation to booking.</p>
        </div>
      </section>
    </main>
  );
};

export default AdminDashboard;
