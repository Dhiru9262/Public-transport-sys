const express = require("express");

const {
  createOrder,
  verifyPayment,
} = require("../controllers/paymentController");

const protect = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// Create Razorpay order
router.post("/order", protect, allowRoles("CUSTOMER"), createOrder);

// Verify payment
router.post("/verify", protect, allowRoles("CUSTOMER"), verifyPayment);

module.exports = router;
