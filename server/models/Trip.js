const mongoose = require("mongoose");

const tripSchema = new mongoose.Schema(
  {
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Route",
      required: true,
    },

    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      required: true,
    },

    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    date: {
      type: Date,
      required: true,
    },

    departureTime: {
      type: String,
      required: true,
    },

    arrivalTime: {
      type: String,
    },

    status: {
      type: String,
      enum: [
        "DRAFT",
        "FARE_PENDING",
        "SCHEDULED",
        "IN_PROGRESS",
        "COMPLETED",
        "CANCELLED",
      ],
      default: "DRAFT",
    },
  },
  {
    timestamps: true,
  },
);

tripSchema.index({
  driver: 1,
  date: 1,
});

tripSchema.index({
  vehicle: 1,
  date: 1,
});

tripSchema.index({
  route: 1,
  date: 1,
});

tripSchema.index({
  date: 1,
  status: 1,
});
module.exports = mongoose.model("Trip", tripSchema);
