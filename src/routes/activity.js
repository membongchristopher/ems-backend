const express  = require("express");
const router   = express.Router();
const { protect, adminOnly } = require("../middleware/auth");

router.get("/", protect, adminOnly, async (req, res) => {
  try {
    const Activity = require("../models/Activity");
    const activity = await Activity.find()
      .sort({ time: -1 })
      .limit(20);
    res.json(activity.map(a => ({
      id:      a._id,
      type:    a.type,
      message: a.message,
      time:    a.time,
    })));
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
