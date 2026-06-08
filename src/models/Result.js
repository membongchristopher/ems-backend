const mongoose = require('mongoose');

const resultSchema = new mongoose.Schema(
  {
    exam:          { type: mongoose.Schema.Types.ObjectId, ref: 'Exam',   required: true },
    student:       { type: mongoose.Schema.Types.ObjectId, ref: 'User',   required: true },
    // MCQ answers — index matches question index, -1 = skipped
    answers:       [{ type: Number }],
    // Theory answers — key is question _id, value is student's typed answer
    theoryAnswers: [{
      questionId:    { type: String },
      answer:        { type: String, default: '' },
      suggestedMark: { type: Number, default: 0 },
      finalMark:     { type: Number, default: null },
      marked:        { type: Boolean, default: false },
    }],
    score:         { type: Number, required: true, min: 0, max: 100 },
    passed:        { type: Boolean, required: true },
    // Theory marking status
    theoryPending: { type: Boolean, default: false },
    submittedAt:   { type: Date, default: Date.now },
  },
  { timestamps: true }
);

resultSchema.index({ exam: 1, student: 1 }, { unique: true });

module.exports = mongoose.model('Result', resultSchema);
