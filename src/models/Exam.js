const mongoose = require('mongoose');

const examSchema = new mongoose.Schema(
  {
    title:         { type: String, required: true, trim: true },
    course:        { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    duration:      { type: Number, required: true, min: 1 },
    passingScore:  { type: Number, required: true, min: 0, max: 100 },
    availableFrom: { type: Date, required: true },
    availableTo:   { type: Date, required: true },
  },
  { timestamps: true }
);

// Compute status dynamically — never stored in DB
examSchema.methods.getStatus = function () {
  const now = new Date();
  if (now < this.availableFrom) return 'upcoming';
  if (now > this.availableTo)   return 'ended';
  return 'active';
};

// Add status to JSON output automatically
examSchema.set('toJSON', {
  transform: function (doc, ret) {
    const now = new Date();
    if (now < ret.availableFrom)      ret.status = 'upcoming';
    else if (now > ret.availableTo)   ret.status = 'ended';
    else                              ret.status = 'active';
    // Normalize courseId for frontend
    if (ret.course && typeof ret.course === 'object') {
      ret.courseId = ret.course._id;
    } else {
      ret.courseId = ret.course;
    }
    return ret;
  }
});

module.exports = mongoose.model('Exam', examSchema);
