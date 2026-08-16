const express = require("express");

const {
  getMyTrips,
  getTripPassengers,
  createOfflineBooking,
} = require("../controllers/driverBookingController");

const protect = require("../middleware/authMiddleware");

const allowRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// Assigned trips
router.get("/trips", protect, allowRoles("AGENT"), getMyTrips);

// Passenger list
router.get(
  "/trips/:tripId/passengers",
  protect,
  allowRoles("AGENT"),
  getTripPassengers,
);

router.post(
  "/trips/:tripId/bookings",
  protect,
  allowRoles("AGENT"),
  createOfflineBooking,
);

module.exports = router;
