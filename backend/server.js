require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const venueRoutes = require("./routes/venueRoutes");
const adminRoutes = require("./routes/adminRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const { apiLimiter } = require("./middleware/rateLimiters");
const favouriteRoutes = require("./routes/favouriteRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

const app = express();
app.use(cors({
  origin: "http://localhost:5173"
}));
const PORT = process.env.PORT || 5000;

// Websites allowed to call this API from a browser (comma-separated in .env)
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim());

// Security headers
app.use(helmet());

// CORS: requests with no Origin (PowerShell, curl) pass; browsers must match the list
app.use(
  cors({
    origin: (origin, callback) =>
      callback(null, !origin || allowedOrigins.includes(origin)),
  })
);

// Parse incoming JSON request bodies (max 10 KB)
app.use(express.json({ limit: "10kb" }));

// Health check endpoint (before the rate limit, so monitoring never gets blocked)
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "KhelMandal API is running",
  });
});

// General rate limit for everything else under /api
app.use("/api", apiLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/venues", venueRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/favourites", favouriteRoutes);
app.use("/api/notifications", notificationRoutes);

const paymentRoutes = require("./routes/paymentRoutes");
app.use("/api/payments", paymentRoutes);

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Error handler (must have 4 parameters so Express treats it as an error handler)
app.use((err, req, res, next) => {
  // Invalid JSON in the request body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON in request body" });
  }

  // Request body over the size limit
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Request body is too large" });
  }

  console.error(err);
  res.status(500).json({ message: "Internal server error" });
});

// Connect to MongoDB first, then start listening
const startServer = async () => {
  await connectDB();

  app.listen(PORT, "localhost", () => {
    console.log(`KhelMandal API running at http://localhost:${PORT}`);
  });
};

startServer();