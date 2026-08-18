const Payment = require("../models/Payment");
const SeatLock = require("../models/SeatLock");

// ======================================
// EXPIRE ABANDONED PAYMENTS
// ======================================

const expireAbandonedPayments = async () => {
  try {
    const now = new Date();

    // Find payments that are still CREATED
    // but whose associated seat lock has expired
    const payments = await Payment.find({
      status: "CREATED",
      booking: null,
    }).populate("lock");

    let expiredCount = 0;

    for (const payment of payments) {
      // If the lock no longer exists,
      // MongoDB TTL may already have removed it.
      if (!payment.lock) {
        payment.status = "EXPIRED";

        await payment.save();

        expiredCount++;

        continue;
      }

      // If lock has expired
      if (payment.lock.expiresAt <= now) {
        payment.status = "EXPIRED";

        await payment.save();

        expiredCount++;
      }
    }

    if (expiredCount > 0) {
      console.log(`Expired ${expiredCount} abandoned payment(s)`);
    }
  } catch (error) {
    console.error("Payment cleanup error:", error);
  }
};

module.exports = {
  expireAbandonedPayments,
};
