const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      default: null,
    },
    lock: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SeatLock",
      required: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 0,
    },

    currency: {
      type: String,
      default: "INR",
    },

    razorpayOrderId: {
      type: String,
      required: true,
      unique: true,
    },

    razorpayPaymentId: {
      type: String,
      default: null,
    },

    razorpaySignature: {
      type: String,
      default: null,
    },
    webhookEventId: {
      type: String,
      default: undefined,
    },

    webhookProcessedAt: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: ["CREATED", "PAID", "FAILED", "EXPIRED", "REFUNDED"],
      default: "CREATED",
    },

    refundId: {
      type: String,
      default: null,
    },

    refundedAmount: {
      type: Number,
      default: 0,
    },

    refundedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

paymentSchema.index(
  { webhookEventId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      webhookEventId: {
        $type: "string",
      },
    },
  },
);
paymentSchema.index({
  status: 1,
  createdAt: 1,
});
paymentSchema.index({
  customer: 1,
  createdAt: -1,
});
module.exports = mongoose.model("Payment", paymentSchema);
