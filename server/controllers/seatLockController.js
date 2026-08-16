const SeatLock = require("../models/SeatLock");
const Trip = require("../models/Trip");
const { emitSeatUpdate } = require("../socket/seatSocket");

const { createSeatLock } = require("../services/seatLockService");

// ======================================
// LOCK SEAT
// ======================================

const lockSeat = async (req, res) => {
  try {
    const { tripId, boardingStop, droppingStop, seatNumber } = req.body;

    // ----------------------------------
    // Validate request
    // ----------------------------------

    if (!tripId || !boardingStop || !droppingStop || !seatNumber) {
      return res.status(400).json({
        success: false,
        message:
          "tripId, boardingStop, droppingStop and seatNumber are required",
      });
    }

    // ----------------------------------
    // Get trip
    // ----------------------------------

    const trip = await Trip.findById(tripId)
      .populate("route")
      .populate("vehicle");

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

    // ----------------------------------
    // Find stops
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

    const seat = Number(seatNumber);

    if (!Number.isInteger(seat) || seat < 1 || seat > trip.vehicle.totalSeats) {
      return res.status(400).json({
        success: false,
        message: "Invalid seat number",
      });
    }

    // ----------------------------------
    // Create lock
    // ----------------------------------

    let lock;

    try {
      lock = await createSeatLock({
        tripId,

        seatNumber: String(seat),

        boardingSequence: fromStop.sequence,

        droppingSequence: toStop.sequence,

        customerId: req.user.id,
      });

      emitSeatUpdate({
        tripId,

        seatNumber: lock.seatNumber,

        status: "LOCKED",

        boardingSequence: lock.boardingSequence,

        droppingSequence: lock.droppingSequence,
      });
    } catch (error) {
      if (error.message === "SEAT_ALREADY_BOOKED") {
        return res.status(409).json({
          success: false,
          message:
            "This seat is already booked for the selected journey segment",
        });
      }

      if (error.message === "SEAT_ALREADY_LOCKED") {
        return res.status(409).json({
          success: false,
          message: "This seat is temporarily locked by another customer",
        });
      }

      throw error;
    }

    // ----------------------------------
    // Response
    // ----------------------------------

    res.status(201).json({
      success: true,

      message: "Seat temporarily locked",

      lock: {
        id: lock._id,

        tripId: lock.trip,

        seatNumber: lock.seatNumber,

        boardingSequence: lock.boardingSequence,

        droppingSequence: lock.droppingSequence,

        expiresAt: lock.expiresAt,
      },
    });
  } catch (error) {
    console.error("Lock seat error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// ======================================
// GET MY ACTIVE LOCK
// ======================================

const getMySeatLock = async (req, res) => {
  try {
    const { tripId } = req.params;

    const lock = await SeatLock.findOne({
      trip: tripId,

      customer: req.user.id,

      expiresAt: {
        $gt: new Date(),
      },
    });

    if (!lock) {
      return res.status(404).json({
        success: false,
        message: "No active seat lock found",
      });
    }

    res.status(200).json({
      success: true,
      lock,
    });
  } catch (error) {
    console.error("Get seat lock error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// ======================================
// RELEASE LOCK
// ======================================

const releaseSeatLock = async (req, res) => {
  try {
    const { lockId } = req.params;

    const lock = await SeatLock.findOne({
      _id: lockId,
      customer: req.user.id,
    });

    if (!lock) {
      return res.status(404).json({
        success: false,
        message: "Seat lock not found",
      });
    }

    await SeatLock.deleteOne({
      _id: lockId,
    });

    emitSeatUpdate({
      tripId: lock.trip,

      seatNumber: lock.seatNumber,

      status: "AVAILABLE",

      boardingSequence: lock.boardingSequence,

      droppingSequence: lock.droppingSequence,
    });

    res.status(200).json({
      success: true,
      message: "Seat lock released",
    });
  } catch (error) {
    console.error("Release seat lock error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

module.exports = {
  lockSeat,
  getMySeatLock,
  releaseSeatLock,
};
