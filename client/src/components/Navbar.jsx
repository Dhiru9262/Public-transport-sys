import { Link } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          TransitGo
        </Link>

        {isAuthenticated && (
          <div className="nav-right">
            <span className="nav-user">{user?.name}</span>

            {user?.role === "CUSTOMER" && (
              <>
                <Link to="/customer">Dashboard</Link>

                <Link to="/customer/bookings">My Bookings</Link>
              </>
            )}

            {user?.role === "AGENT" && (
              <>
                <Link to="/agent">Dashboard</Link>

                <Link to="/agent/trips">My Trips</Link>
              </>
            )}

            {user?.role === "ADMIN" && (
              <>
                <Link to="/admin">Dashboard</Link>
              </>
            )}

            {user?.role === "OWNER" && (
              <>
                <Link to="/owner/trips">My Trips</Link>
              </>
            )}
            <NotificationBell />

            <button className="nav-logout" onClick={logout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
