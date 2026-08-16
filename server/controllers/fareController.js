const Fare = require("../models/Fare");
const Trip = require("../models/Trip");
const Vehicle = require("../models/Vehicle");

const {
  generateFareCombinations,
  areAllFaresConfigured,
} = require("../services/fareService");

// =========================
// GET FARE CONFIGURATION
// =========================

const getTripFares = async (req, res) => {
  try {
    const { tripId } = req.params;

    const trip = await Trip.findById(tripId)
      .populate("route")
      .populate("vehicle");

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    // Owner can only access their own vehicle's trips
    if (req.user.role === "OWNER") {
      const vehicle = await Vehicle.findById(trip.vehicle._id);

      if (!vehicle || vehicle.owner.toString() !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: "You do not have access to this trip",
        });
      }
    }

    const combinations = await generateFareCombinations(tripId);

    const existingFares = await Fare.find({
      trip: tripId,
    });

    const fareMap = new Map();

    existingFares.forEach((fare) => {
      const key = `${fare.fromStop.toString()}_${fare.toStop.toString()}`;

      fareMap.set(key, fare.amount);
    });

    const fares = combinations.map((combination) => {
      const key = `${combination.fromStop._id.toString()}_${combination.toStop._id.toString()}`;

      return {
        fromStop: {
          id: combination.fromStop._id,
          name: combination.fromStop.name,
          sequence: combination.fromStop.sequence,
        },

        toStop: {
          id: combination.toStop._id,
          name: combination.toStop.name,
          sequence: combination.toStop.sequence,
        },

        amount: fareMap.has(key) ? fareMap.get(key) : null,
      };
    });

    res.status(200).json({
      success: true,
      tripId,
      tripStatus: trip.status,
      fares,
    });
  } catch (error) {
    console.error("Get fares error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// =========================
// SAVE FARES
// =========================

const saveTripFares = async (req, res) => {
  try {
    const { tripId } = req.params;
    const { fares } = req.body;

    if (!Array.isArray(fares)) {
      return res.status(400).json({
        success: false,
        message: "Fares must be an array",
      });
    }

    const trip = await Trip.findById(tripId)
      .populate("route")
      .populate("vehicle");

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    // Only FARE_PENDING trips can be configured
    if (trip.status !== "FARE_PENDING") {
      return res.status(400).json({
        success: false,
        message: "Fares can only be configured for FARE_PENDING trips",
      });
    }

    // Verify owner
    if (req.user.role === "OWNER") {
      const vehicle = await Vehicle.findById(trip.vehicle._id);

      if (!vehicle || vehicle.owner.toString() !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: "You do not own this trip",
        });
      }
    }

    const stops = trip.route.stops;

    // Create a lookup of valid stops
    const stopMap = new Map();

    stops.forEach((stop) => {
      stopMap.set(stop._id.toString(), stop);
    });

    // Validate each submitted fare
    for (const fare of fares) {
      if (!fare.fromStop || !fare.toStop || fare.amount === undefined) {
        return res.status(400).json({
          success: false,
          message: "fromStop, toStop and amount are required",
        });
      }

      if (fare.amount < 0) {
        return res.status(400).json({
          success: false,
          message: "Fare cannot be negative",
        });
      }

      const fromStop = stopMap.get(fare.fromStop.toString());

      const toStop = stopMap.get(fare.toStop.toString());

      if (!fromStop || !toStop) {
        return res.status(400).json({
          success: false,
          message: "Invalid stop for this trip",
        });
      }

      // Critical rule:
      // FROM must come before TO
      if (fromStop.sequence >= toStop.sequence) {
        return res.status(400).json({
          success: false,
          message: "Invalid stop direction",
        });
      }
    }

    // Save / update fares
    for (const fare of fares) {
      await Fare.findOneAndUpdate(
        {
          trip: tripId,
          fromStop: fare.fromStop,
          toStop: fare.toStop,
        },
        {
          trip: tripId,
          fromStop: fare.fromStop,
          toStop: fare.toStop,
          amount: fare.amount,
        },
        {
          upsert: true,
          new: true,
          setDefaultsOnInsert: true,
        },
      );
    }

    const allConfigured = await areAllFaresConfigured(tripId);

    // Once every fare exists,
    // trip becomes SCHEDULED
    if (allConfigured) {
      trip.status = "SCHEDULED";

      await trip.save();
    }

    const savedFares = await Fare.find({
      trip: tripId,
    });

    res.status(200).json({
      success: true,
      message: allConfigured
        ? "All fares saved. Trip is now scheduled."
        : "Fares saved successfully.",
      tripStatus: trip.status,
      fares: savedFares,
    });
  } catch (error) {
    console.error("Save fares error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// =========================
// GET EXACT FARE
// =========================

const getExactFare = async (req, res) => {
  try {
    const { tripId, fromStopId, toStopId } = req.params;

    const fare = await Fare.findOne({
      trip: tripId,
      fromStop: fromStopId,
      toStop: toStopId,
    });

    if (!fare) {
      return res.status(404).json({
        success: false,
        message: "Fare not configured",
      });
    }

    res.status(200).json({
      success: true,
      fare,
    });
  } catch (error) {
    console.error("Get exact fare error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

module.exports = {
  getTripFares,
  saveTripFares,
  getExactFare,
};
