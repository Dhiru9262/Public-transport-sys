import { useState } from "react";
import { Link, useLocation } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();

  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!isAuthenticated) {
    return (
      <nav className="navbar">
        <div className="navbar-inner">
          <Link to="/" className="brand">
            TransitGo
          </Link>
        </div>
      </nav>
    );
  }

  const isActive = (path) => {
    if (path === "/customer") {
      return location.pathname === "/customer";
    }

    return location.pathname.startsWith(path);
  };

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  const handleLogout = () => {
    closeMobileMenu();
    logout();
  };

  return (
    <>
      {/* ======================================
          DESKTOP NAVBAR
          ====================================== */}

      <nav className="navbar">
        <div className="navbar-inner">
          <Link to="/" className="brand">
            TransitGo
          </Link>

          <div className="nav-right">
            <span className="nav-user">{user?.name || "User"}</span>

            {/* CUSTOMER */}

            {user?.role === "CUSTOMER" && (
              <>
                <Link
                  to="/customer"
                  className={
                    isActive("/customer") ? "nav-link active" : "nav-link"
                  }
                >
                  Dashboard
                </Link>

                <Link
                  to="/customer/bookings"
                  className={
                    isActive("/customer/bookings")
                      ? "nav-link active"
                      : "nav-link"
                  }
                >
                  My Bookings
                </Link>
              </>
            )}

            {/* AGENT */}

            {user?.role === "AGENT" && (
              <>
                <Link
                  to="/agent"
                  className={
                    isActive("/agent") ? "nav-link active" : "nav-link"
                  }
                >
                  Dashboard
                </Link>

                <Link
                  to="/agent/trips"
                  className={
                    isActive("/agent/trips") ? "nav-link active" : "nav-link"
                  }
                >
                  My Trips
                </Link>
              </>
            )}

            {/* OWNER */}

            {user?.role === "OWNER" && (
              <>
                <Link
                  to="/owner"
                  className={
                    isActive("/owner") ? "nav-link active" : "nav-link"
                  }
                >
                  Dashboard
                </Link>

                <Link
                  to="/owner/trips"
                  className={
                    isActive("/owner/trips") ? "nav-link active" : "nav-link"
                  }
                >
                  My Trips
                </Link>
              </>
            )}

            {/* ADMIN */}

            {user?.role === "ADMIN" && (
              <Link
                to="/admin"
                className={isActive("/admin") ? "nav-link active" : "nav-link"}
              >
                Dashboard
              </Link>
            )}

            <NotificationBell />

            <button type="button" className="nav-logout" onClick={logout}>
              Logout
            </button>
          </div>
        </div>
      </nav>

      {/* ======================================
          MOBILE HEADER
          ====================================== */}

      <header className="mobile-header">
        <Link to="/" className="mobile-brand" onClick={closeMobileMenu}>
          TransitGo
        </Link>

        <div className="mobile-header-actions">
          <NotificationBell />

          <button
            type="button"
            className="mobile-menu-button"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((current) => !current)}
          >
            {mobileMenuOpen ? "✕" : "☰"}
          </button>
        </div>
      </header>

      {/* ======================================
          MOBILE MENU
          ====================================== */}

      {mobileMenuOpen && (
        <div className="mobile-menu-overlay" onClick={closeMobileMenu}>
          <div
            className="mobile-menu"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mobile-menu-user">
              <div className="mobile-user-avatar">
                {user?.name?.charAt(0)?.toUpperCase() || "U"}
              </div>

              <div>
                <strong>{user?.name || "User"}</strong>

                <span>{user?.role || ""}</span>
              </div>
            </div>

            {/* CUSTOMER */}

            {user?.role === "CUSTOMER" && (
              <>
                <Link
                  to="/customer"
                  className="mobile-menu-link"
                  onClick={closeMobileMenu}
                >
                  <span>⌂</span>
                  Dashboard
                </Link>

                <Link
                  to="/customer/bookings"
                  className="mobile-menu-link"
                  onClick={closeMobileMenu}
                >
                  <span>▣</span>
                  My Bookings
                </Link>
              </>
            )}

            {/* AGENT */}

            {user?.role === "AGENT" && (
              <>
                <Link
                  to="/agent"
                  className="mobile-menu-link"
                  onClick={closeMobileMenu}
                >
                  <span>⌂</span>
                  Dashboard
                </Link>

                <Link
                  to="/agent/trips"
                  className="mobile-menu-link"
                  onClick={closeMobileMenu}
                >
                  <span>🚌</span>
                  My Trips
                </Link>
              </>
            )}

            {/* OWNER */}

            {user?.role === "OWNER" && (
              <>
                <Link
                  to="/owner"
                  className="mobile-menu-link"
                  onClick={closeMobileMenu}
                >
                  <span>⌂</span>
                  Dashboard
                </Link>

                <Link
                  to="/owner/trips"
                  className="mobile-menu-link"
                  onClick={closeMobileMenu}
                >
                  <span>🚌</span>
                  My Trips
                </Link>
              </>
            )}

            {/* ADMIN */}

            {user?.role === "ADMIN" && (
              <Link
                to="/admin"
                className="mobile-menu-link"
                onClick={closeMobileMenu}
              >
                <span>⌂</span>
                Dashboard
              </Link>
            )}

            <div className="mobile-menu-divider" />

            <button
              type="button"
              className="mobile-menu-logout"
              onClick={handleLogout}
            >
              <span>↪</span>
              Logout
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;
