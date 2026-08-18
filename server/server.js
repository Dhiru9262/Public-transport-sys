const http = require("http");

const app = require("./app");
const { validateEnv } = require("./config/env");

const connectDB = require("./config/db.js");

const { initializeSocket } = require("./socket");

const { releaseExpiredSeatLocks } = require("./services/seatLockService");
const { startPaymentCleanupJob } = require("./jobs/paymentCleanupJob");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  validateEnv();
  await connectDB();

  const httpServer = http.createServer(app);

  initializeSocket(httpServer);

  httpServer.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);

    console.log(`Socket.IO running on port ${PORT}`);
  });

  startPaymentCleanupJob();
  // ======================================
  // EXPIRED SEAT LOCK CHECKER
  // ======================================

  setInterval(releaseExpiredSeatLocks, 5000);
};

startServer();
