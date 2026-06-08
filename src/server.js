require("dotenv").config();
const express   = require("express");
const cors      = require("cors");
const connectDB = require("../config/db");

// Connect to MongoDB
connectDB();

const app = express();

// Middleware
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173", credentials: true }));
app.use(express.json());

// Routes
app.use("/api/auth",        require("./routes/auth"));
app.use("/api/users",       require("./routes/users"));
app.use("/api/users",       require("./routes/bulkImport"));
app.use("/api/courses",     require("./routes/courses"));
app.use("/api/exams",       require("./routes/exams"));
app.use("/api/questions",   require("./routes/questions"));
app.use("/api/results",     require("./routes/results"));
app.use("/api/activity",    require("./routes/activity"));

// Health check
app.get("/api/health", (req, res) => res.json({ status: "EMS API is running" }));

// 404 handler
app.use((req, res) => res.status(404).json({ message: "Route not found." }));

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: "Something went wrong on the server." });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 EMS Server running on http://localhost:${PORT}`));