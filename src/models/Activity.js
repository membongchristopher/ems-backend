const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema(
  {
    type:    { type: String, enum: ["user_registered","exam_submitted","exam_created","course_created"], required: true },
    message: { type: String, required: true },
    time:    { type: Date, default: Date.now },
  },
  { timestamps: false }
);

module.exports = mongoose.model("Activity", activitySchema);
