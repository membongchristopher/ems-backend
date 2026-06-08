require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("./models/User");

const seed = async () => {
  await connectDB();

  // Delete existing admin
  await User.deleteMany({ email: "admin@ems.com" });

  // Create admin — let the User model hash the password via pre-save hook
  await User.create({
    name:     "Admin User",
    email:    "admin@ems.com",
    password: "admin123",
    role:     "admin",
    status:   "active",
  });

  console.log("✅ Admin account seeded: admin@ems.com / admin123");
  process.exit();
};

seed().catch(err => { console.error(err); process.exit(1); });
