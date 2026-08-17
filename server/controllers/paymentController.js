const mongoose = require("mongoose");
const Payment = require("../models/Payment");
const SeatLock = require("../models/SeatLock");
const Booking = require("../models/Booking");
const Trip = require("../models/Trip");
const Fare = require("../models/Fare");
const { emitSeatUpdate } = require("../socket/seatSocket");
const { createNotification } = require("../services/notificationService");

const {
  createPaymentOrder,
  verifyPaymentSignature,
} = require("../services/paymentService");

const generateBookingNumber = require("../utils/generateBookingNumber");

// ======================================
// CREATE PAYMENT ORDER
// ======================================

const createOrder = async (req, res) => {
  try {
    const { lockId } = req.body;

    if (!lockId) {
      return res.status(400).json({
        success: false,
        message: "lockId is required",
      });
    }

    // ----------------------------------
    // Find customer's lock
    // ----------------------------------

    const lock = await SeatLock.findOne({
      _id: lockId,
      customer: req.user.id,
      expiresAt: {
        $gt: new Date(),
      },
    });

    if (!lock) {
      return res.status(404).json({
        success: false,
        message: "Seat lock not found or expired",
      });
    }

    // ----------------------------------
    // Get trip
    // ----------------------------------

    const trip = await Trip.findById(lock.trip)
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
        message: "Trip is no longer available",
      });
    }

    // ----------------------------------
    // Find exact fare
    // ----------------------------------

    const fromStop = trip.route.stops.find(
      (stop) => stop.sequence === lock.boardingSequence,
    );

    const toStop = trip.route.stops.find(
      (stop) => stop.sequence === lock.droppingSequence,
    );

    if (!fromStop || !toStop) {
      return res.status(400).json({
        success: false,
        message: "Invalid journey segment",
      });
    }

    const fare = await Fare.findOne({
      trip: trip._id,
      fromStop: fromStop._id,
      toStop: toStop._id,
    });

    if (!fare) {
      return res.status(400).json({
        success: false,
        message: "Fare not configured",
      });
    }

    // ----------------------------------
    // Create Razorpay order
    // ----------------------------------

    const receipt = `trip_${trip._id}_${Date.now()}`;

    const razorpayOrder = await createPaymentOrder({
      amount: fare.amount,
      receipt,
    });

    // ----------------------------------
    // Store payment
    // ----------------------------------

    const payment = await Payment.create({
      booking: null,

      lock: lock._id,

      customer: req.user.id,

      amount: fare.amount,

      currency: "INR",

      razorpayOrderId: razorpayOrder.id,

      status: "CREATED",
    });

    res.status(201).json({
      success: true,

      payment: {
        id: payment._id,

        amount: fare.amount,

        currency: "INR",

        razorpayOrderId: razorpayOrder.id,

        razorpayKeyId: process.env.RAZORPAY_KEY_ID,
      },
    });
  } catch (error) {
    console.error("Create payment order error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// ======================================
// VERIFY PAYMENT + CONFIRM BOOKING
// ======================================

const verifyPayment = async (req, res) => {
  try {
    const { lockId, razorpayPaymentId, razorpayOrderId, razorpaySignature } =
      req.body;

    if (
      !lockId ||
      !razorpayPaymentId ||
      !razorpayOrderId ||
      !razorpaySignature
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment verification data is incomplete",
      });
    }

    // ----------------------------------
    // Find customer's active lock
    // ----------------------------------

    const lock = await SeatLock.findOne({
      _id: lockId,
      customer: req.user.id,
      expiresAt: {
        $gt: new Date(),
      },
    });

    if (!lock) {
      return res.status(400).json({
        success: false,
        message: "Seat lock expired or not found",
      });
    }

    // ----------------------------------
    // Find payment using OUR database
    // ----------------------------------

    const payment = await Payment.findOne({
      razorpayOrderId,
      customer: req.user.id,
      lock: lock._id,
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment record not found",
      });
    }

    // ----------------------------------
    // Important:
    // Don't trust order ID from browser
    // ----------------------------------

    const validSignature = verifyPaymentSignature({
      orderId: payment.razorpayOrderId,

      paymentId: razorpayPaymentId,

      receivedSignature: razorpaySignature,
    });

    if (!validSignature) {
      return res.status(400).json({
        success: false,
        message: "Payment signature verification failed",
      });
    }

    // ----------------------------------
    // Prevent duplicate confirmation
    // ----------------------------------

    // if (payment.status === "PAID") {
    //   return res.status(200).json({
    //     success: true,
    //     message: "Payment was already verified",
    //   });
    // }

    if (payment.status === "PAID" && payment.booking) {
      const existingBooking = await require("../models/Booking")
        .findById(payment.booking)
        .populate({
          path: "trip",
          populate: {
            path: "driver",
            select: "name phone email",
          },
        });

      if (existingBooking) {
        const trip = existingBooking.trip;

        const boardingStop = trip.route?.stops?.find(
          (stop) =>
            stop._id.toString() === existingBooking.boardingStop.toString(),
        );

        const droppingStop = trip.route?.stops?.find(
          (stop) =>
            stop._id.toString() === existingBooking.droppingStop.toString(),
        );

        return res.status(200).json({
          success: true,

          message: "Payment was already verified",

          booking: {
            id: existingBooking._id,

            bookingNumber: existingBooking.bookingNumber,

            tripId: existingBooking.trip._id,

            seatNumber: existingBooking.seatNumber,

            boardingStop: boardingStop ? boardingStop.name : null,

            droppingStop: droppingStop ? droppingStop.name : null,

            fare: existingBooking.fare,

            status: existingBooking.status,

            paymentStatus: existingBooking.paymentStatus,

            driver: trip.driver
              ? {
                  name: trip.driver.name,

                  phone: trip.driver.phone,

                  email: trip.driver.email,
                }
              : null,
          },
        });
      }
    }
    // ----------------------------------
    // Get trip
    // ----------------------------------

    const trip = await Trip.findById(lock.trip)
      .populate("route")
      .populate("vehicle")
      .populate("driver", "name email phone");

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    // ----------------------------------
    // Get stops
    // ----------------------------------

    const boardingStop = trip.route.stops.find(
      (stop) => stop.sequence === lock.boardingSequence,
    );

    const droppingStop = trip.route.stops.find(
      (stop) => stop.sequence === lock.droppingSequence,
    );

    if (!boardingStop || !droppingStop) {
      return res.status(400).json({
        success: false,
        message: "Journey segment no longer exists",
      });
    }

    // ----------------------------------
    // Verify exact fare again
    // ----------------------------------

    const fare = await Fare.findOne({
      trip: trip._id,
      fromStop: boardingStop._id,
      toStop: droppingStop._id,
    });

    if (!fare) {
      return res.status(400).json({
        success: false,
        message: "Fare not found",
      });
    }

    // ----------------------------------
    // Verify amount
    // ----------------------------------

    if (fare.amount !== payment.amount) {
      return res.status(400).json({
        success: false,
        message: "Payment amount does not match booking fare",
      });
    }

    // ======================================
    // ATOMIC BOOKING CONFIRMATION
    // ======================================

    const session = await mongoose.startSession();

    let booking;
    let bookingAlreadyExists = false;

    try {
      await session.withTransaction(async () => {
        // ----------------------------------
        // Re-check payment inside transaction
        // ----------------------------------

        const paymentInTransaction = await Payment.findOne({
          _id: payment._id,
        }).session(session);

        if (!paymentInTransaction) {
          throw new Error("PAYMENT_NOT_FOUND");
        }

        // ----------------------------------
        // If another request already created
        // the booking, use that booking
        // ----------------------------------

        if (paymentInTransaction.booking) {
          const existingBooking = await Booking.findById(
            paymentInTransaction.booking,
          ).session(session);

          if (existingBooking) {
            booking = existingBooking;
            bookingAlreadyExists = true;
            return;
          }
        }

        // ----------------------------------
        // Create booking
        // ----------------------------------

        const bookings = await Booking.create(
          [
            {
              bookingNumber: generateBookingNumber(),

              customer: req.user.id,

              trip: trip._id,

              seatNumber: lock.seatNumber,

              boardingStop: boardingStop._id,

              droppingStop: droppingStop._id,

              boardingSequence: lock.boardingSequence,

              droppingSequence: lock.droppingSequence,

              fare: fare.amount,

              status: "CONFIRMED",

              paymentStatus: "PAID",

              bookingType: "ONLINE",

              paymentMethod: "RAZORPAY",
            },
          ],
          {
            session,
          },
        );

        booking = bookings[0];

        // ----------------------------------
        // Update payment
        // ----------------------------------

        paymentInTransaction.booking = booking._id;

        paymentInTransaction.razorpayPaymentId = razorpayPaymentId;

        paymentInTransaction.razorpaySignature = razorpaySignature;

        paymentInTransaction.status = "PAID";

        await paymentInTransaction.save({
          session,
        });

        // ----------------------------------
        // Delete seat lock
        // ----------------------------------

        await SeatLock.deleteOne(
          {
            _id: lock._id,
            customer: req.user.id,
          },
          {
            session,
          },
        );
      });
    } finally {
      await session.endSession();
    }
    // ======================================
    // CREATE CUSTOMER NOTIFICATIONS
    // ======================================

    if (!bookingAlreadyExists) {
      await createNotification({
        user: booking.customer,
        type: "PAYMENT_SUCCESS",
        title: "Payment successful",
        message: `Payment for booking ${booking.bookingNumber} was successful.`,
        booking: booking._id,
        trip: trip._id,
      });

      await createNotification({
        user: booking.customer,
        type: "BOOKING_CONFIRMED",
        title: "Booking confirmed",
        message: `Your booking ${booking.bookingNumber} has been confirmed.`,
        booking: booking._id,
        trip: trip._id,
      });

      await createNotification({
        user: booking.customer,
        type: "TICKET_GENERATED",
        title: "Ticket generated",
        message: `Your ticket for booking ${booking.bookingNumber} is ready.`,
        booking: booking._id,
        trip: trip._id,
      });
    }
    // ----------------------------------
    // Delete lock
    // ----------------------------------

    // await SeatLock.deleteOne({
    //   _id: lock._id,
    // });

    emitSeatUpdate({
      tripId: trip._id,

      seatNumber: booking.seatNumber,

      status: "BOOKED",

      boardingSequence: booking.boardingSequence,

      droppingSequence: booking.droppingSequence,
    });

    res.status(200).json({
      success: true,

      message: "Payment verified and booking confirmed",

      booking: {
        id: booking._id,

        bookingNumber: booking.bookingNumber,

        tripId: trip._id,

        seatNumber: booking.seatNumber,

        boardingStop: boardingStop.name,

        droppingStop: droppingStop.name,

        fare: booking.fare,

        status: booking.status,

        paymentStatus: booking.paymentStatus,

        driver: {
          name: trip.driver.name,

          phone: trip.driver.phone,
        },
      },
    });
  } catch (error) {
    console.error("Verify payment error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

module.exports = {
  createOrder,
  verifyPayment,
};
