const dotenv = require("dotenv");
dotenv.config();
const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const vehicleRoutes = require("./routes/vehicleRoutes");
const routeRoutes = require("./routes/routeRoutes");
const tripRoutes = require("./routes/tripRoutes");
const fareRoutes = require("./routes/fareRoutes");
const customerRoutes = require("./routes/customerRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const seatLockRoutes = require("./routes/seatLockRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const customerBookingRoutes = require("./routes/customerBookingRoutes");
const driverRoutes = require("./routes/driverRoutes");
const { razorpayWebhook } = require("./controllers/razorpayWebhookController");
const userRoutes = require("./routes/userRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const app = express();

// Middlewares
app.use(cors());

// ======================================
// RAZORPAY WEBHOOK
// MUST COME BEFORE express.json()
// ======================================

app.post(
  "/api/payments/webhook",
  express.raw({
    type: "application/json",
  }),
  razorpayWebhook,
);

app.use(express.json());

// routes
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/vehicles", vehicleRoutes);
app.use("/api/routes", routeRoutes);
app.use("/api/trips", tripRoutes);
app.use("/api/fares", fareRoutes);
app.use("/api/customer", customerRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/seat-locks", seatLockRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/customer/bookings", customerBookingRoutes);
app.use("/api/driver", driverRoutes);
app.use("/api/users", userRoutes);
app.use("/api/notifications", notificationRoutes);

// Test route
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Public Transport API is running",
  });
});

module.exports = app;
