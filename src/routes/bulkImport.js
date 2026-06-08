const express  = require("express");
const router   = express.Router();
const { protect, adminOnly } = require("../middleware/auth");

// POST /api/users/bulk-import
router.post("/bulk-import", protect, adminOnly, async (req, res) => {
  try {
    const User     = require("../models/User");
    const Activity = require("../models/Activity");

    const { students } = req.body;
    if (!students || !Array.isArray(students) || students.length === 0)
      return res.status(400).json({ message: "No student data provided." });

    const results = { created: [], failed: [] };

    for (const s of students) {
      try {
        const { name, email, password } = s;
        if (!name || !email || !password) {
          results.failed.push({ email: email || "unknown", reason: "Missing name, email or password." });
          continue;
        }
        const exists = await User.findOne({ email: email.toLowerCase().trim() });
        if (exists) {
          results.failed.push({ email, reason: "Email already exists." });
          continue;
        }
        await User.create({
          name:   name.trim(),
          email:  email.toLowerCase().trim(),
          password: password.trim(),
          role:   "student",
          status: "active",
        });
        results.created.push({ name, email });
      } catch (err) {
        results.failed.push({ email: s.email || "unknown", reason: err.message });
      }
    }

    if (results.created.length > 0) {
      await Activity.create({
        type:    "user_registered",
        message: `${results.created.length} student(s) imported via CSV`,
      });
    }

    res.json({
      message:  `${results.created.length} student(s) created, ${results.failed.length} failed.`,
      created:  results.created,
      failed:   results.failed,
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;