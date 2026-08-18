const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    bookingNumber: {
      type: String,
      unique: true,
      required: true,
    },

    // Online booking:
    // linked to the logged-in CUSTOMER.
    //
    // Offline booking:
    // this can be null because the passenger
    // may not have a customer account.
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // Used for offline / counter bookings.
    passengerName: {
      type: String,
      trim: true,
      default: null,
    },

    passengerPhone: {
      type: String,
      trim: true,
      default: null,
    },

    passengerEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: null,
    },

    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trip",
      required: true,
    },

    seatNumber: {
      type: String,
      required: true,
    },

    boardingStop: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    droppingStop: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    boardingSequence: {
      type: Number,
      required: true,
    },

    droppingSequence: {
      type: Number,
      required: true,
    },

    fare: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: ["PENDING", "CONFIRMED", "CANCELLED", "EXPIRED"],
      default: "PENDING",
    },

    paymentStatus: {
      type: String,
      enum: ["PENDING", "PAID", "FAILED", "REFUNDED"],
      default: "PENDING",
    },

    // How the booking was created.
    bookingType: {
      type: String,
      enum: ["ONLINE", "OFFLINE"],
      default: "ONLINE",
    },

    // How the passenger paid.
    paymentMethod: {
      type: String,
      enum: ["RAZORPAY", "CASH", "COUNTER"],
      default: "RAZORPAY",
    },
  },
  {
    timestamps: true,
  },
);

bookingSchema.index({
  trip: 1,
  seatNumber: 1,
  status: 1,
});

bookingSchema.index({
  customer: 1,
  createdAt: -1,
});

bookingSchema.index({
  trip: 1,
  status: 1,
});

bookingSchema.index({
  customer: 1,
  status: 1,
});

module.exports = mongoose.model("Booking", bookingSchema);
