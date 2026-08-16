const Trip = require("../models/Trip");
const Booking = require("../models/Booking");
const Fare = require("../models/Fare");

const { isSeatAvailable } = require("../services/seatService");
const generateBookingNumber = require("../utils/generateBookingNumber");
const { emitSeatUpdate } = require("../socket/seatSocket");
// ======================================
// MY ASSIGNED TRIPS
// ======================================

const getMyTrips = async (req, res) => {
  try {
    const trips = await Trip.find({
      driver: req.user.id,
    })
      .populate("route")
      .populate("vehicle", "vehicleNumber type totalSeats")
      .sort({
        date: 1,
      });

    const result = trips.map((trip) => ({
      tripId: trip._id,

      date: trip.date,

      departureTime: trip.departureTime,

      arrivalTime: trip.arrivalTime,

      status: trip.status,

      route: trip.route
        ? {
            id: trip.route._id,
            name: trip.route.name,
            stops: trip.route.stops,
          }
        : null,

      vehicle: trip.vehicle
        ? {
            vehicleNumber: trip.vehicle.vehicleNumber,
            type: trip.vehicle.type,
            totalSeats: trip.vehicle.totalSeats,
          }
        : null,
    }));

    res.status(200).json({
      success: true,
      count: result.length,
      trips: result,
    });
  } catch (error) {
    console.error("Get assigned trips error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// ======================================
// PASSENGERS OF MY ASSIGNED TRIP
// ======================================

const getTripPassengers = async (req, res) => {
  try {
    const { tripId } = req.params;

    // ----------------------------------
    // Verify that this trip is assigned
    // to the logged-in AGENT
    // ----------------------------------

    const trip = await Trip.findOne({
      _id: tripId,
      driver: req.user.id,
    })
      .populate("route")
      .populate("vehicle", "vehicleNumber type totalSeats");

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found or not assigned to you",
      });
    }

    // ----------------------------------
    // Get confirmed passengers
    // ----------------------------------

    const bookings = await Booking.find({
      trip: tripId,
      status: "CONFIRMED",
    })
      .populate("customer", "name email phone")
      .populate("boardingStop")
      .populate("droppingStop")
      .sort({
        seatNumber: 1,
      });

    const passengers = bookings.map((booking) => ({
      bookingNumber: booking.bookingNumber,

      passenger: {
        name:
          booking.bookingType === "OFFLINE"
            ? booking.passengerName
            : booking.customer?.name,

        phone:
          booking.bookingType === "OFFLINE"
            ? booking.passengerPhone
            : booking.customer?.phone,

        email:
          booking.bookingType === "OFFLINE"
            ? booking.passengerEmail
            : booking.customer?.email,
      },

      seatNumber: booking.seatNumber,

      boardingStop: booking.boardingStop?.name,

      droppingStop: booking.droppingStop?.name,

      fare: booking.fare,

      status: booking.status,

      bookingType: booking.bookingType,

      paymentMethod: booking.paymentMethod,
    }));

    res.status(200).json({
      success: true,

      trip: {
        id: trip._id,

        route: trip.route?.name,

        date: trip.date,

        departureTime: trip.departureTime,

        arrivalTime: trip.arrivalTime,

        vehicleNumber: trip.vehicle?.vehicleNumber,
      },

      count: passengers.length,

      passengers,
    });
  } catch (error) {
    console.error("Get trip passengers error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// ======================================
// CREATE OFFLINE / COUNTER BOOKING
// ======================================

const createOfflineBooking = async (req, res) => {
  try {
    const { tripId } = req.params;

    const {
      passengerName,
      passengerPhone,
      passengerEmail,
      boardingStop,
      droppingStop,
      seatNumber,
      paymentMethod = "CASH",
    } = req.body;

    // ----------------------------------
    // Validate passenger information
    // ----------------------------------

    if (!passengerName || !passengerPhone) {
      return res.status(400).json({
        success: false,
        message: "Passenger name and phone are required",
      });
    }

    // ----------------------------------
    // Validate journey information
    // ----------------------------------

    if (!boardingStop || !droppingStop || !seatNumber) {
      return res.status(400).json({
        success: false,
        message: "boardingStop, droppingStop and seatNumber are required",
      });
    }

    // ----------------------------------
    // Validate payment method
    // ----------------------------------

    if (!["CASH", "COUNTER"].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method",
      });
    }

    // ----------------------------------
    // Get trip
    // ----------------------------------

    const trip = await Trip.findOne({
      _id: tripId,
      driver: req.user.id,
    })
      .populate("route")
      .populate("vehicle");

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found or not assigned to you",
      });
    }

    // ----------------------------------
    // Trip must be scheduled
    // ----------------------------------

    if (trip.status !== "SCHEDULED") {
      return res.status(400).json({
        success: false,
        message: "Offline booking is available only for scheduled trips",
      });
    }

    // ----------------------------------
    // Find route stops
    // ----------------------------------

    const fromStop = trip.route.stops.find(
      (stop) => stop._id.toString() === boardingStop.toString(),
    );

    const toStop = trip.route.stops.find(
      (stop) => stop._id.toString() === droppingStop.toString(),
    );

    if (!fromStop || !toStop) {
      return res.status(400).json({
        success: false,
        message: "Invalid boarding or dropping stop",
      });
    }

    // ----------------------------------
    // Validate direction
    // ----------------------------------

    if (fromStop.sequence >= toStop.sequence) {
      return res.status(400).json({
        success: false,
        message: "Boarding stop must come before dropping stop",
      });
    }

    // ----------------------------------
    // Validate seat
    // ----------------------------------

    const requestedSeat = Number(seatNumber);

    if (
      !Number.isInteger(requestedSeat) ||
      requestedSeat < 1 ||
      requestedSeat > trip.vehicle.totalSeats
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid seat number",
      });
    }

    // ----------------------------------
    // Get exact fare
    // ----------------------------------

    const fare = await Fare.findOne({
      trip: tripId,
      fromStop: fromStop._id,
      toStop: toStop._id,
    });

    if (!fare) {
      return res.status(400).json({
        success: false,
        message: "Fare is not configured for this journey",
      });
    }

    // ----------------------------------
    // Check seat availability
    // ----------------------------------

    const available = await isSeatAvailable(
      tripId,
      String(requestedSeat),
      fromStop.sequence,
      toStop.sequence,
    );

    if (!available) {
      return res.status(409).json({
        success: false,
        message: "Selected seat is not available for this journey segment",
      });
    }

    // ----------------------------------
    // Create offline booking
    // ----------------------------------

    const booking = await Booking.create({
      bookingNumber: generateBookingNumber(),

      customer: null,

      passengerName: passengerName.trim(),

      passengerPhone: passengerPhone.trim(),

      passengerEmail: passengerEmail?.trim() || null,

      trip: tripId,

      seatNumber: String(requestedSeat),

      boardingStop: fromStop._id,

      droppingStop: toStop._id,

      boardingSequence: fromStop.sequence,

      droppingSequence: toStop.sequence,

      fare: fare.amount,

      status: "CONFIRMED",

      paymentStatus: "PAID",

      bookingType: "OFFLINE",

      paymentMethod,
    });

    emitSeatUpdate({
      tripId,

      seatNumber: booking.seatNumber,

      status: "BOOKED",

      boardingSequence: booking.boardingSequence,

      droppingSequence: booking.droppingSequence,
    });

    res.status(201).json({
      success: true,

      message: "Offline booking created successfully",

      booking: {
        id: booking._id,

        bookingNumber: booking.bookingNumber,

        passengerName: booking.passengerName,

        passengerPhone: booking.passengerPhone,

        passengerEmail: booking.passengerEmail,

        seatNumber: booking.seatNumber,

        boardingStop: {
          id: fromStop._id,
          name: fromStop.name,
        },

        droppingStop: {
          id: toStop._id,
          name: toStop.name,
        },

        fare: booking.fare,

        status: booking.status,

        paymentStatus: booking.paymentStatus,

        bookingType: booking.bookingType,

        paymentMethod: booking.paymentMethod,
      },
    });
  } catch (error) {
    console.error("Create offline booking error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

module.exports = {
  getMyTrips,
  getTripPassengers,
  createOfflineBooking,
};
