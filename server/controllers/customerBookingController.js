const Booking = require("../models/Booking");

// ======================================
// GET MY BOOKINGS
// ======================================

const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      customer: req.user.id,
    })
      .populate({
        path: "trip",
        populate: [
          {
            path: "route",
          },
          {
            path: "vehicle",
          },
          {
            path: "driver",
            select: "name phone",
          },
        ],
      })
      .sort({
        createdAt: -1,
      });

    const result = bookings.map((booking) => {
      const trip = booking.trip;

      const boardingStop = trip.route.stops.find(
        (stop) => stop._id.toString() === booking.boardingStop.toString(),
      );

      const droppingStop = trip.route.stops.find(
        (stop) => stop._id.toString() === booking.droppingStop.toString(),
      );

      return {
        bookingId: booking._id,

        bookingNumber: booking.bookingNumber,

        status: booking.status,

        paymentStatus: booking.paymentStatus,

        seatNumber: booking.seatNumber,

        fare: booking.fare,

        bookingType: booking.bookingType,

        trip: {
          id: trip._id,

          date: trip.date,

          departureTime: trip.departureTime,

          arrivalTime: trip.arrivalTime,
        },

        route: {
          id: trip.route._id,

          name: trip.route.name,
        },

        boardingStop: boardingStop ? boardingStop.name : null,

        droppingStop: droppingStop ? droppingStop.name : null,

        driver:
          booking.status === "CONFIRMED"
            ? {
                name: trip.driver.name,

                phone: trip.driver.phone,
              }
            : null,
      };
    });

    res.status(200).json({
      success: true,
      count: result.length,
      bookings: result,
    });
  } catch (error) {
    console.error("Get my bookings error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// ======================================
// GET SINGLE BOOKING
// ======================================

const getMyBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;

    const booking = await Booking.findOne({
      _id: bookingId,
      customer: req.user.id,
    }).populate({
      path: "trip",
      populate: [
        {
          path: "route",
        },
        {
          path: "vehicle",
        },
        {
          path: "driver",
          select: "name phone email",
        },
      ],
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    const trip = booking.trip;

    const boardingStop = trip.route.stops.find(
      (stop) => stop._id.toString() === booking.boardingStop.toString(),
    );

    const droppingStop = trip.route.stops.find(
      (stop) => stop._id.toString() === booking.droppingStop.toString(),
    );

    res.status(200).json({
      success: true,

      booking: {
        id: booking._id,

        bookingNumber: booking.bookingNumber,

        status: booking.status,

        paymentStatus: booking.paymentStatus,

        seatNumber: booking.seatNumber,

        fare: booking.fare,

        bookingType: booking.bookingType,

        trip: {
          id: trip._id,

          date: trip.date,

          departureTime: trip.departureTime,

          arrivalTime: trip.arrivalTime,
        },

        route: {
          id: trip.route._id,

          name: trip.route.name,
        },

        boardingStop: boardingStop ? boardingStop.name : null,

        droppingStop: droppingStop ? droppingStop.name : null,

        driver:
          booking.status === "CONFIRMED"
            ? {
                name: trip.driver.name,

                phone: trip.driver.phone,

                email: trip.driver.email,
              }
            : null,
      },
    });
  } catch (error) {
    console.error("Get booking error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

module.exports = {
  getMyBookings,
  getMyBooking,
};
