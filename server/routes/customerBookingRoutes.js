const express = require("express");

const {
  getMyBookings,
  getMyBooking,
} = require("../controllers/customerBookingController");

const protect = require("../middleware/authMiddleware");

const allowRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// My bookings
router.get("/", protect, allowRoles("CUSTOMER"), getMyBookings);

// Single booking
router.get("/:bookingId", protect, allowRoles("CUSTOMER"), getMyBooking);

module.exports = router;
