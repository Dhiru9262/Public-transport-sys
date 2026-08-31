import { NavLink } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

const BottomNavigation = () => {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return null;
  }

  // --------------------------------------
  // CUSTOMER
  // --------------------------------------

  if (user?.role === "CUSTOMER") {
    return (
      <nav className="bottom-navigation">
        <NavLink
          to="/customer"
          end
          className={({ isActive }) =>
            `bottom-nav-item ${isActive ? "active" : ""}`
          }
        >
          <span className="bottom-nav-icon">⌂</span>

          <span className="bottom-nav-label">Home</span>
        </NavLink>

        <NavLink
          to="/customer/bookings"
          className={({ isActive }) =>
            `bottom-nav-item ${isActive ? "active" : ""}`
          }
        >
          <span className="bottom-nav-icon">▣</span>

          <span className="bottom-nav-label">Bookings</span>
        </NavLink>

        <NavLink
          to="/customer/trips"
          className={({ isActive }) =>
            `bottom-nav-item ${isActive ? "active" : ""}`
          }
        >
          <span className="bottom-nav-icon">🚌</span>

          <span className="bottom-nav-label">Trips</span>
        </NavLink>

        <NavLink
          to="/customer/profile"
          className={({ isActive }) =>
            `bottom-nav-item ${isActive ? "active" : ""}`
          }
        >
          <span className="bottom-nav-icon">♙</span>

          <span className="bottom-nav-label">Profile</span>
        </NavLink>
      </nav>
    );
  }

  // --------------------------------------
  // AGENT
  // --------------------------------------

  if (user?.role === "AGENT") {
    return (
      <nav className="bottom-navigation">
        <NavLink
          to="/agent"
          end
          className={({ isActive }) =>
            `bottom-nav-item ${isActive ? "active" : ""}`
          }
        >
          <span className="bottom-nav-icon">⌂</span>

          <span className="bottom-nav-label">Home</span>
        </NavLink>

        <NavLink
          to="/agent/trips"
          className={({ isActive }) =>
            `bottom-nav-item ${isActive ? "active" : ""}`
          }
        >
          <span className="bottom-nav-icon">🚌</span>

          <span className="bottom-nav-label">Trips</span>
        </NavLink>
      </nav>
    );
  }

  // --------------------------------------
  // OWNER
  // --------------------------------------

  if (user?.role === "OWNER") {
    return (
      <nav className="bottom-navigation">
        <NavLink
          to="/owner"
          end
          className={({ isActive }) =>
            `bottom-nav-item ${isActive ? "active" : ""}`
          }
        >
          <span className="bottom-nav-icon">⌂</span>

          <span className="bottom-nav-label">Home</span>
        </NavLink>

        <NavLink
          to="/owner/trips"
          className={({ isActive }) =>
            `bottom-nav-item ${isActive ? "active" : ""}`
          }
        >
          <span className="bottom-nav-icon">🚌</span>

          <span className="bottom-nav-label">Trips</span>
        </NavLink>
      </nav>
    );
  }

  // --------------------------------------
  // ADMIN
  // --------------------------------------

  if (user?.role === "ADMIN") {
    return (
      <nav className="bottom-navigation">
        <NavLink
          to="/admin"
          end
          className={({ isActive }) =>
            `bottom-nav-item ${isActive ? "active" : ""}`
          }
        >
          <span className="bottom-nav-icon">⌂</span>

          <span className="bottom-nav-label">Dashboard</span>
        </NavLink>
      </nav>
    );
  }

  return null;
};

export default BottomNavigation;
