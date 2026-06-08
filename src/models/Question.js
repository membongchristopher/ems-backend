const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    text:          { type: String, required: true, trim: true },
    type:          { type: String, enum: ['mcq', 'theory'], default: 'mcq' },
    // MCQ fields
    options:       [{ type: String }],
    correctOption: { type: Number, min: 0, max: 3, default: 0 },
    // Theory fields
    keywords:      [{ type: String }],  // keywords for auto-marking
    maxMarks:      { type: Number, default: 10 }, // max marks for theory
    // Common fields
    difficulty:    { type: String, enum: ['easy', 'medium', 'hard'], default: 'easy' },
    category:      { type: String, required: true, trim: true },
    exam:          { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Question', questionSchema);
