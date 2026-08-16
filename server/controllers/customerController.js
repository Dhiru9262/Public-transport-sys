const Trip = require("../models/Trip");
const Fare = require("../models/Fare");

// =========================
// SEARCH TRIPS
// =========================

const searchTrips = async (req, res) => {
  try {
    const { fromStop, toStop, date } = req.query;

    // -------------------------
    // Validate input
    // -------------------------

    if (!fromStop || !toStop || !date) {
      return res.status(400).json({
        success: false,
        message: "fromStop, toStop and date are required",
      });
    }

    // -------------------------
    // Validate date
    // -------------------------

    const searchDate = new Date(date);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (searchDate < today) {
      return res.status(400).json({
        success: false,
        message: "Cannot search trips for a past date",
      });
    }

    if (isNaN(searchDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid date",
      });
    }

    // Start of selected date
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    // End of selected date
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    // -------------------------
    // Find scheduled trips
    // -------------------------

    const trips = await Trip.find({
      date: {
        $gte: startOfDay,
        $lte: endOfDay,
      },

      status: {
        $in: ["SCHEDULED"],
      },
    })
      .populate("route")
      .populate("vehicle", "vehicleNumber type totalSeats seatLayout")
      .populate("driver", "name")
      .sort({
        departureTime: 1,
      });

    const results = [];

    // -------------------------
    // Check each trip
    // -------------------------

    for (const trip of trips) {
      const stops = trip.route.stops;

      const requestedFromStop = fromStop.trim().toLowerCase();

      const requestedToStop = toStop.trim().toLowerCase();

      const boardingStop = stops.find(
        (stop) => stop.name.trim().toLowerCase() === requestedFromStop,
      );

      const droppingStop = stops.find(
        (stop) => stop.name.trim().toLowerCase() === requestedToStop,
      );

      // Stop doesn't belong to route
      if (!boardingStop || !droppingStop) {
        continue;
      }

      // -------------------------
      // Important:
      // FROM must come before TO
      // -------------------------

      if (boardingStop.sequence >= droppingStop.sequence) {
        continue;
      }

      // -------------------------
      // Find exact fare
      // -------------------------

      const fare = await Fare.findOne({
        trip: trip._id,
        fromStop: boardingStop._id,
        toStop: droppingStop._id,
      });

      // No configured fare
      if (!fare) {
        continue;
      }

      results.push({
        tripId: trip._id,

        route: {
          id: trip.route._id,
          name: trip.route.name,
        },

        boardingStop: {
          id: boardingStop._id,
          name: boardingStop.name,
          sequence: boardingStop.sequence,
        },

        droppingStop: {
          id: droppingStop._id,
          name: droppingStop.name,
          sequence: droppingStop.sequence,
        },

        vehicle: {
          id: trip.vehicle._id,
          vehicleNumber: trip.vehicle.vehicleNumber,
          type: trip.vehicle.type,
          totalSeats: trip.vehicle.totalSeats,
          seatLayout: trip.vehicle.seatLayout,
        },

        driver: {
          name: trip.driver.name,
        },

        date: trip.date,

        departureTime: trip.departureTime,

        arrivalTime: trip.arrivalTime,

        fare: fare.amount,

        status: trip.status,
      });
    }

    res.status(200).json({
      success: true,
      count: results.length,
      trips: results,
    });
  } catch (error) {
    console.error("Search trips error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// =========================
// GET TRIP DETAILS
// =========================

const getCustomerTripDetails = async (req, res) => {
  try {
    const { tripId } = req.params;

    const { fromStop, toStop } = req.query;

    if (!fromStop || !toStop) {
      return res.status(400).json({
        success: false,
        message: "fromStop and toStop are required",
      });
    }

    const trip = await Trip.findById(tripId)
      .populate("route")
      .populate("vehicle", "vehicleNumber type totalSeats seatLayout")
      .populate("driver", "name");

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    if (trip.status !== "SCHEDULED") {
      return res.status(400).json({
        success: false,
        message: "This trip is not available for booking",
      });
    }

    const boardingStop = trip.route.stops.find(
      (stop) => stop._id.toString() === fromStop,
    );

    const droppingStop = trip.route.stops.find(
      (stop) => stop._id.toString() === toStop,
    );

    if (!boardingStop || !droppingStop) {
      return res.status(400).json({
        success: false,
        message: "Invalid boarding or dropping stop",
      });
    }

    if (boardingStop.sequence >= droppingStop.sequence) {
      return res.status(400).json({
        success: false,
        message: "Invalid journey direction",
      });
    }

    const fare = await Fare.findOne({
      trip: trip._id,
      fromStop: boardingStop._id,
      toStop: droppingStop._id,
    });

    if (!fare) {
      return res.status(404).json({
        success: false,
        message: "Fare is not configured for this journey",
      });
    }

    res.status(200).json({
      success: true,

      trip: {
        id: trip._id,

        route: {
          id: trip.route._id,
          name: trip.route.name,
        },

        boardingStop: {
          id: boardingStop._id,
          name: boardingStop.name,
          sequence: boardingStop.sequence,
        },

        droppingStop: {
          id: droppingStop._id,
          name: droppingStop.name,
          sequence: droppingStop.sequence,
        },

        date: trip.date,

        departureTime: trip.departureTime,

        arrivalTime: trip.arrivalTime,

        vehicle: {
          id: trip.vehicle._id,
          vehicleNumber: trip.vehicle.vehicleNumber,
          type: trip.vehicle.type,
          totalSeats: trip.vehicle.totalSeats,
          seatLayout: trip.vehicle.seatLayout,
        },

        driver: {
          name: trip.driver.name,
        },

        fare: fare.amount,

        status: trip.status,
      },
    });
  } catch (error) {
    console.error("Get customer trip details error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

module.exports = {
  searchTrips,
  getCustomerTripDetails,
};
