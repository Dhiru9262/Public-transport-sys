import { Link } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";

const CustomerDashboard = () => {
  const { user } = useAuth();

  return (
    <main className="page-container dashboard-page">
      <section className="dashboard-hero">
        <div>
          <p className="eyebrow">CUSTOMER DASHBOARD</p>

          <h1>
            Where are you going,
            {` ${user?.name?.split(" ")[0]}`}?
          </h1>

          <p>
            Search buses, choose your seat, and book your journey in a few
            simple steps.
          </p>
        </div>

        <Link to="/customer/search" className="primary-button">
          Search Trips
        </Link>
      </section>

      <section className="dashboard-grid">
        <Link to="/customer/search" className="dashboard-card">
          <div className="dashboard-icon">🔎</div>

          <h3>Search Trips</h3>

          <p>Find available buses by route and date.</p>
        </Link>

        <Link to="/customer/bookings" className="dashboard-card">
          <div className="dashboard-icon">🎫</div>

          <h3>My Bookings</h3>

          <p>View your confirmed tickets and driver details.</p>
        </Link>
      </section>
    </main>
  );
};

export default CustomerDashboard;
