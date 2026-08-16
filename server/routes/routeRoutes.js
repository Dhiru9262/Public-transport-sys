const express = require("express");

const {
  createRoute,
  getRoutes,
  getRoute,
  updateRoute,
  updateRouteStatus,
  getAllStops,
} = require("../controllers/routeController");

const protect = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// Create route
router.post("/", protect, allowRoles("ADMIN"), createRoute);

// Get all routes
router.get("/", protect, allowRoles("ADMIN", "OWNER"), getRoutes);

// Get all stops

router.get("/stops", protect, getAllStops);

// Get one route
router.get("/:id", protect, allowRoles("ADMIN", "OWNER"), getRoute);

// Update route
router.put("/:id", protect, allowRoles("ADMIN"), updateRoute);

// Block / activate route
router.patch("/:id/status", protect, allowRoles("ADMIN"), updateRouteStatus);

module.exports = router;
