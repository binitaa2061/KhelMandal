require("dotenv").config();

const express = require("express");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const venueRoutes = require("./routes/venueRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();
const PORT = 5000;

// Parse incoming JSON request bodies
app.use(express.json());

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "KhelMandal API is running",
  });
});
app.use("/api/auth", authRoutes);
app.use("/api/venues", venueRoutes);
app.use("/api/admin", adminRoutes);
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