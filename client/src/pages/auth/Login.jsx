import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";

const Login = () => {
  const navigate = useNavigate();

  const { login } = useAuth();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  // ======================================
  // HANDLE INPUT
  // ======================================

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));

    setError("");
  };

  // ======================================
  // LOGIN
  // ======================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");

    if (!formData.email || !formData.password) {
      setError("Please enter your email and password.");

      return;
    }

    try {
      setLoading(true);

      const response = await login(formData.email.trim(), formData.password);

      console.log("Login response:", response);

      const loggedInUser = response?.user;

      if (!loggedInUser) {
        throw new Error("User information was not returned by the server.");
      }

      console.log("Logged in user:", loggedInUser);

      // ==================================
      // CUSTOMER
      // ==================================

      if (loggedInUser.role === "CUSTOMER") {
        navigate("/customer", {
          replace: true,
        });

        return;
      }

      // ==================================
      // OWNER
      // ==================================

      if (loggedInUser.role === "OWNER") {
        navigate("/owner/trips", {
          replace: true,
        });

        return;
      }

      // ==================================
      // AGENT
      // ==================================

      if (loggedInUser.role === "AGENT") {
        navigate("/agent", {
          replace: true,
        });

        return;
      }

      // ==================================
      // ADMIN
      // ==================================

      if (loggedInUser.role === "ADMIN") {
        navigate("/admin", {
          replace: true,
        });

        return;
      }

      // ==================================
      // UNKNOWN ROLE
      // ==================================

      setError("Your account has an invalid role.");
    } catch (error) {
      console.error("Login error:", error);

      setError(
        error.response?.data?.message ||
          error.message ||
          "Unable to login. Please check your credentials.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-container">
        {/* ==================================
            BRAND PANEL
            ================================== */}

        <div className="auth-brand-panel">
          <div className="auth-brand-content">
            <p className="eyebrow">TRANSITGO</p>

            <h1>
              Travel
              <br />
              with confidence.
            </h1>

            <p>
              Search buses, choose your seat, and book your journey with ease.
            </p>
          </div>

          <div className="auth-brand-decoration">
            <span>✦</span>
            <span>✦</span>
            <span>✦</span>
          </div>
        </div>

        {/* ==================================
            LOGIN FORM
            ================================== */}

        <div className="auth-form-panel">
          <div className="auth-form-header">
            <p className="eyebrow">WELCOME BACK</p>

            <h2>Sign in</h2>

            <p>Login to manage your journeys and bookings.</p>
          </div>

          {/* ERROR */}

          {error && <div className="auth-error">{error}</div>}

          {/* FORM */}

          <form className="auth-form" onSubmit={handleSubmit}>
            {/* EMAIL */}

            <div className="auth-field">
              <label htmlFor="email">Email address</label>

              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleChange}
                disabled={loading}
              />
            </div>

            {/* PASSWORD */}

            <div className="auth-field">
              <div className="auth-label-row">
                <label htmlFor="password">Password</label>

                <button
                  type="button"
                  className="auth-forgot"
                  onClick={() =>
                    setError("Password reset is not available yet.")
                  }
                >
                  Forgot password?
                </button>
              </div>

              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleChange}
                disabled={loading}
              />
            </div>

            {/* LOGIN */}

            <button
              type="submit"
              className="primary-button auth-submit"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign in"}

              {!loading && <span>→</span>}
            </button>
          </form>

          {/* SIGNUP */}

          <div className="auth-switch">
            <span>Don't have an account?</span>

            <Link to="/signup">Create an account</Link>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Login;
