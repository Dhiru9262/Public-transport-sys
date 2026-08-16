const Route = require("../models/Route");

// =========================
// CREATE ROUTE
// =========================

const createRoute = async (req, res) => {
  try {
    const { name, stops } = req.body;

    if (!name || !stops) {
      return res.status(400).json({
        success: false,
        message: "Route name and stops are required",
      });
    }

    if (!Array.isArray(stops)) {
      return res.status(400).json({
        success: false,
        message: "Stops must be an array",
      });
    }

    if (stops.length < 2) {
      return res.status(400).json({
        success: false,
        message: "A route must have at least two stops",
      });
    }

    // Validate stop names
    for (const stop of stops) {
      if (!stop.name || stop.name.trim() === "") {
        return res.status(400).json({
          success: false,
          message: "Every stop must have a name",
        });
      }
    }

    // Generate sequence on backend
    const formattedStops = stops.map((stop, index) => ({
      name: stop.name.trim(),
      sequence: index + 1,
    }));

    const route = await Route.create({
      name: name.trim(),
      stops: formattedStops,
    });

    res.status(201).json({
      success: true,
      message: "Route created successfully",
      route,
    });
  } catch (error) {
    console.error("Create route error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// =========================
// GET ALL ROUTES
// =========================

const getRoutes = async (req, res) => {
  try {
    const routes = await Route.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: routes.length,
      routes,
    });
  } catch (error) {
    console.error("Get routes error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// =========================
// GET SINGLE ROUTE
// =========================

const getRoute = async (req, res) => {
  try {
    const route = await Route.findById(req.params.id);

    if (!route) {
      return res.status(404).json({
        success: false,
        message: "Route not found",
      });
    }

    res.status(200).json({
      success: true,
      route,
    });
  } catch (error) {
    console.error("Get route error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// =========================
// UPDATE ROUTE
// =========================

const updateRoute = async (req, res) => {
  try {
    const { name, stops } = req.body;

    const route = await Route.findById(req.params.id);

    if (!route) {
      return res.status(404).json({
        success: false,
        message: "Route not found",
      });
    }

    if (name) {
      route.name = name.trim();
    }

    if (stops) {
      if (!Array.isArray(stops)) {
        return res.status(400).json({
          success: false,
          message: "Stops must be an array",
        });
      }

      if (stops.length < 2) {
        return res.status(400).json({
          success: false,
          message: "A route must have at least two stops",
        });
      }

      for (const stop of stops) {
        if (!stop.name || stop.name.trim() === "") {
          return res.status(400).json({
            success: false,
            message: "Every stop must have a name",
          });
        }
      }

      route.stops = stops.map((stop, index) => ({
        name: stop.name.trim(),
        sequence: index + 1,
      }));
    }

    await route.save();

    res.status(200).json({
      success: true,
      message: "Route updated successfully",
      route,
    });
  } catch (error) {
    console.error("Update route error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// =========================
// CHANGE ROUTE STATUS
// =========================

const updateRouteStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!["ACTIVE", "BLOCKED"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status",
      });
    }

    const route = await Route.findById(req.params.id);

    if (!route) {
      return res.status(404).json({
        success: false,
        message: "Route not found",
      });
    }

    route.status = status;

    await route.save();

    res.status(200).json({
      success: true,
      message: `Route ${status.toLowerCase()} successfully`,
      route,
    });
  } catch (error) {
    console.error("Update route status error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// ======================================
// GET ALL STOPS
// ======================================

// ======================================
// GET ALL UNIQUE STOPS
// ======================================

const getAllStops = async (req, res) => {
  try {
    const routes = await Route.find({}).select("stops");

    const stopMap = new Map();

    for (const route of routes) {
      for (const stop of route.stops) {
        // Same city can have different MongoDB
        // IDs because stops are embedded inside routes.
        //
        // Therefore, for the global stop list,
        // deduplicate by NAME instead of _id.

        const key = stop.name.trim().toLowerCase();

        if (!stopMap.has(key)) {
          stopMap.set(key, {
            _id: stop._id,
            name: stop.name.trim(),
          });
        }
      }
    }

    const stops = Array.from(stopMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    );

    res.status(200).json({
      success: true,
      count: stops.length,
      stops,
    });
  } catch (error) {
    console.error("Get all stops error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

module.exports = {
  createRoute,
  getRoutes,
  getRoute,
  updateRoute,
  updateRouteStatus,
  getAllStops,
};
