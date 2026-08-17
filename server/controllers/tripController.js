const Trip = require("../models/Trip");
const Route = require("../models/Route");
const Vehicle = require("../models/Vehicle");
const User = require("../models/User");
const Booking = require("../models/Booking");
const SeatLock = require("../models/SeatLock");

const { generateSeatNumbers } = require("../services/vehicleSeatService");

const { segmentsOverlap } = require("../services/seatLockService");
const { timeToMinutes, timesOverlap } = require("../utils/timeUtils");
// =========================
// CREATE TRIP
// =========================

const createTrip = async (req, res) => {
  try {
    const { route, vehicle, driver, date, departureTime, arrivalTime } =
      req.body;

    // Basic validation
    const departureMinutes = timeToMinutes(departureTime);
    const arrivalMinutes = timeToMinutes(arrivalTime);

    if (departureMinutes === null || arrivalMinutes === null) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid departure or arrival time. Use formats like 10:00 AM or 22:00",
      });
    }

    if (departureMinutes >= arrivalMinutes) {
      return res.status(400).json({
        success: false,
        message: "Arrival time must be after departure time",
      });
    }
    if (
      !route ||
      !vehicle ||
      !driver ||
      !date ||
      !departureTime ||
      !arrivalTime
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Route, vehicle, driver, date, departure time and arrival time are required",
      });
    }

    // Check route
    const routeData = await Route.findById(route);

    if (!routeData) {
      return res.status(404).json({
        success: false,
        message: "Route not found",
      });
    }

    if (routeData.status !== "ACTIVE") {
      return res.status(400).json({
        success: false,
        message: "Route is not active",
      });
    }

    // Check vehicle
    const vehicleData = await Vehicle.findById(vehicle);

    if (!vehicleData) {
      return res.status(404).json({
        success: false,
        message: "Vehicle not found",
      });
    }

    if (vehicleData.status !== "ACTIVE") {
      return res.status(400).json({
        success: false,
        message: "Vehicle is not active",
      });
    }

    // Check driver
    const driverData = await User.findOne({
      _id: driver,
      role: "AGENT",
    });

    if (!driverData) {
      return res.status(404).json({
        success: false,
        message: "Driver not found",
      });
    }

    if (driverData.status !== "ACTIVE") {
      return res.status(400).json({
        success: false,
        message: "Driver is not active",
      });
    }

    //
    // ======================================
    // CHECK VEHICLE / DRIVER TIME CONFLICT
    // ======================================

    const existingTrips = await Trip.find({
      date: new Date(date),
      $or: [{ vehicle }, { driver }],
      status: {
        $nin: ["CANCELLED"],
      },
    }).select("vehicle driver departureTime arrivalTime");

    for (const existingTrip of existingTrips) {
      const sameVehicle =
        existingTrip.vehicle.toString() === vehicle.toString();

      const sameDriver = existingTrip.driver.toString() === driver.toString();

      const overlapping = timesOverlap(
        existingTrip.departureTime,
        existingTrip.arrivalTime,
        departureTime,
        arrivalTime,
      );

      if (overlapping && sameVehicle) {
        return res.status(409).json({
          success: false,
          message:
            "This vehicle is already assigned to another trip during this time",
        });
      }

      if (overlapping && sameDriver) {
        return res.status(409).json({
          success: false,
          message:
            "This driver is already assigned to another trip during this time",
        });
      }
    }
    // Create trip
    const trip = await Trip.create({
      route,
      vehicle,
      driver,
      date,
      departureTime,
      arrivalTime,
      status: "FARE_PENDING",
    });

    const populatedTrip = await Trip.findById(trip._id)
      .populate("route")
      .populate("vehicle")
      .populate("driver", "name email phone role status");

    res.status(201).json({
      success: true,
      message: "Trip created successfully",
      trip: populatedTrip,
    });
  } catch (error) {
    console.error("Create trip error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// =========================
// GET ALL TRIPS
// =========================

const getTrips = async (req, res) => {
  try {
    let filter = {};

    // Owner can only see trips
    // involving their vehicles
    if (req.user.role === "OWNER") {
      const ownerVehicles = await Vehicle.find({
        owner: req.user.id,
      }).select("_id");

      const vehicleIds = ownerVehicles.map((vehicle) => vehicle._id);

      filter.vehicle = {
        $in: vehicleIds,
      };
    }

    // Agent can only see trips
    // assigned to that driver
    if (req.user.role === "AGENT") {
      filter.driver = req.user.id;
    }

    const trips = await Trip.find(filter)
      .populate("route")
      .populate("vehicle")
      .populate("driver", "name email phone role status")
      .sort({
        date: 1,
      });

    res.status(200).json({
      success: true,
      count: trips.length,
      trips,
    });
  } catch (error) {
    console.error("Get trips error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};
// =========================
// GET SINGLE TRIP
// =========================

const getTrip = async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id)
      .populate("route")
      .populate("vehicle")
      .populate("driver", "name email phone role status");

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    res.status(200).json({
      success: true,
      trip,
    });
  } catch (error) {
    console.error("Get trip error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// =========================
// UPDATE TRIP
// =========================

const updateTrip = async (req, res) => {
  try {
    const { route, vehicle, driver, date, departureTime, arrivalTime } =
      req.body;

    const trip = await Trip.findById(req.params.id);

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    // Don't modify completed trips
    if (trip.status === "COMPLETED") {
      return res.status(400).json({
        success: false,
        message: "Completed trip cannot be modified",
      });
    }

    if (route) {
      const routeData = await Route.findById(route);

      if (!routeData || routeData.status !== "ACTIVE") {
        return res.status(400).json({
          success: false,
          message: "Invalid or inactive route",
        });
      }

      trip.route = route;
    }

    if (vehicle) {
      const vehicleData = await Vehicle.findById(vehicle);

      if (!vehicleData || vehicleData.status !== "ACTIVE") {
        return res.status(400).json({
          success: false,
          message: "Invalid or inactive vehicle",
        });
      }

      trip.vehicle = vehicle;
    }

    if (driver) {
      const driverData = await User.findOne({
        _id: driver,
        role: "AGENT",
        status: "ACTIVE",
      });

      if (!driverData) {
        return res.status(400).json({
          success: false,
          message: "Invalid or inactive driver",
        });
      }

      trip.driver = driver;
    }

    if (date) {
      trip.date = date;
    }

    if (departureTime) {
      trip.departureTime = departureTime;
    }

    if (arrivalTime) {
      trip.arrivalTime = arrivalTime;
    }

    await trip.save();

    const updatedTrip = await Trip.findById(trip._id)
      .populate("route")
      .populate("vehicle")
      .populate("driver", "name email phone role status");

    res.status(200).json({
      success: true,
      message: "Trip updated successfully",
      trip: updatedTrip,
    });
  } catch (error) {
    console.error("Update trip error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// =========================
// CHANGE TRIP STATUS
// =========================

const updateTripStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      "DRAFT",
      "FARE_PENDING",
      "SCHEDULED",
      "IN_PROGRESS",
      "COMPLETED",
      "CANCELLED",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid trip status",
      });
    }

    const trip = await Trip.findById(req.params.id);

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    trip.status = status;

    await trip.save();

    res.status(200).json({
      success: true,
      message: `Trip status changed to ${status}`,
      trip,
    });
  } catch (error) {
    console.error("Update trip status error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// =========================
// GET SEAT AVAILABILITY
// =========================

const getSeatAvailability = async (req, res) => {
  try {
    const { fromStop, toStop } = req.query;

    const { id: tripId } = req.params;

    if (!fromStop || !toStop) {
      return res.status(400).json({
        success: false,
        message: "fromStop and toStop are required",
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

    const from = trip.route.stops.find(
      (stop) => stop._id.toString() === fromStop.toString(),
    );

    const to = trip.route.stops.find(
      (stop) => stop._id.toString() === toStop.toString(),
    );

    if (!from || !to) {
      return res.status(400).json({
        success: false,
        message: "Invalid boarding or dropping stop",
      });
    }

    if (from.sequence >= to.sequence) {
      return res.status(400).json({
        success: false,
        message: "Invalid journey direction",
      });
    }

    const bookings = await Booking.find({
      trip: tripId,
      status: {
        $in: ["PENDING", "CONFIRMED"],
      },
    });

    const locks = await SeatLock.find({
      trip: tripId,
      expiresAt: {
        $gt: new Date(),
      },
    });

    const seats = generateSeatNumbers(trip.vehicle.totalSeats);

    const result = seats.map((seatNumber) => {
      let status = "AVAILABLE";

      // -------------------------
      // Check bookings
      // -------------------------

      for (const booking of bookings) {
        if (booking.seatNumber !== seatNumber) {
          continue;
        }

        if (
          segmentsOverlap(
            booking.boardingSequence,
            booking.droppingSequence,
            from.sequence,
            to.sequence,
          )
        ) {
          status = "BOOKED";
          break;
        }
      }

      // -------------------------
      // Check locks
      // -------------------------

      if (status === "AVAILABLE") {
        for (const lock of locks) {
          if (lock.seatNumber !== seatNumber) {
            continue;
          }

          if (
            segmentsOverlap(
              lock.boardingSequence,
              lock.droppingSequence,
              from.sequence,
              to.sequence,
            )
          ) {
            status = "LOCKED";
            break;
          }
        }
      }

      return {
        seatNumber,
        status,
      };
    });

    res.status(200).json({
      success: true,

      tripId,

      journey: {
        from: {
          id: from._id,
          name: from.name,
          sequence: from.sequence,
        },

        to: {
          id: to._id,
          name: to.name,
          sequence: to.sequence,
        },
      },

      seats: result,
    });
  } catch (error) {
    console.error("Seat availability error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

module.exports = {
  createTrip,
  getTrips,
  getTrip,
  updateTrip,
  updateTripStatus,
  getSeatAvailability,
};
