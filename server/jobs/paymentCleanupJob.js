const {
  expireAbandonedPayments,
} = require("../services/paymentCleanupService");

// ======================================
// START PAYMENT CLEANUP JOB
// ======================================

const startPaymentCleanupJob = () => {
  // Run immediately when server starts
  expireAbandonedPayments();

  // Then check every minute
  setInterval(() => {
    expireAbandonedPayments();
  }, 60 * 1000);

  console.log("Payment cleanup job started");
};

module.exports = {
  startPaymentCleanupJob,
};
