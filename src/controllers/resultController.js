// Helper — auto-mark theory answer based on keywords
function autoMarkTheory(studentAnswer, keywords, maxMarks) {
  if (!studentAnswer || !keywords || keywords.length === 0) return 0;
  const lower    = studentAnswer.toLowerCase();
  const matched  = keywords.filter(kw => lower.includes(kw.toLowerCase().trim()));
  const ratio    = matched.length / keywords.length;
  return Math.round(ratio * maxMarks);
}

exports.submitExam = async (req, res) => {
  try {
    const Exam     = require("../models/Exam");
    const Question = require("../models/Question");
    const Result   = require("../models/Result");
    const Activity = require("../models/Activity");

    const { examId, answers, theoryAnswers } = req.body;
    const studentId = req.user._id;

    const exam = await Exam.findById(examId);
    if (!exam) return res.status(404).json({ message: "Exam not found." });

    const now = new Date();
    if (now < new Date(exam.availableFrom))
      return res.status(403).json({ message: "Exam has not started yet." });
    if (now > new Date(exam.availableTo))
      return res.status(403).json({ message: "Exam window has closed." });

    const existing = await Result.findOne({ exam: examId, student: studentId });
    if (existing) return res.status(400).json({ message: "You have already submitted this exam." });

    const questions = await Question.find({ exam: examId });
    const mcqQs     = questions.filter(q => q.type === 'mcq' || !q.type);
    const theoryQs  = questions.filter(q => q.type === 'theory');

    // Score MCQ
    const mcqTotal   = mcqQs.length;
    const mcqCorrect = mcqTotal > 0
      ? (answers || []).filter((ans, i) => ans === mcqQs[i]?.correctOption).length : 0;
    const mcqScore   = mcqTotal > 0 ? (mcqCorrect / mcqTotal) * 100 : 0;

    // Auto-mark theory
    let theoryTotalMarks = 0;
    let theoryEarned     = 0;
    const processedTheory = theoryQs.map(q => {
      const studentAns = (theoryAnswers || []).find(
        (a) => a.questionId === q._id.toString()
      );
      const answer       = studentAns?.answer ?? '';
      const suggestedMark = autoMarkTheory(answer, q.keywords, q.maxMarks);
      theoryTotalMarks  += q.maxMarks;
      theoryEarned      += suggestedMark;
      return {
        questionId:    q._id.toString(),
        answer,
        suggestedMark,
        finalMark:     null,
        marked:        false,
      };
    });

    // Combined score
    const theoryPending = theoryQs.length > 0;
    let finalScore;

    if (mcqTotal === 0 && theoryQs.length > 0) {
      // Theory only — pending until admin marks
      finalScore = theoryTotalMarks > 0
        ? Math.round((theoryEarned / theoryTotalMarks) * 100) : 0;
    } else if (theoryQs.length === 0) {
      // MCQ only
      finalScore = Math.round(mcqScore);
    } else {
      // Mixed — weight equally
      const theoryPct = theoryTotalMarks > 0
        ? (theoryEarned / theoryTotalMarks) * 100 : 0;
      finalScore = Math.round((mcqScore + theoryPct) / 2);
    }

    const passed = finalScore >= exam.passingScore;

    const result = await Result.create({
      exam:          examId,
      student:       studentId,
      answers:       answers || [],
      theoryAnswers: processedTheory,
      score:         finalScore,
      passed,
      theoryPending,
    });

    const populated = await Result.findById(result._id)
      .populate("exam",    "title passingScore")
      .populate("student", "name email");

    await Activity.create({
      type:    "exam_submitted",
      message: `${req.user.name} submitted "${exam.title}" — Score: ${finalScore}%${theoryPending ? ' (Theory pending)' : ''}`,
    });

    res.status(201).json(populated);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// PUT /api/results/:id/mark — admin marks theory answers
exports.markTheory = async (req, res) => {
  try {
    const Result   = require("../models/Result");
    const Exam     = require("../models/Exam");
    const { theoryMarks } = req.body;
    // theoryMarks: [{ questionId, finalMark }]

    const result = await Result.findById(req.params.id)
      .populate("exam", "passingScore");
    if (!result) return res.status(404).json({ message: "Result not found." });

    let theoryEarned     = 0;
    let theoryTotalMarks = 0;

    const Question = require("../models/Question");
    const questions = await Question.find({ exam: result.exam._id, type: 'theory' });

    result.theoryAnswers = result.theoryAnswers.map(ta => {
      const mark = theoryMarks.find((m) => m.questionId === ta.questionId);
      if (mark) {
        ta.finalMark = mark.finalMark;
        ta.marked    = true;
      }
      theoryEarned += ta.finalMark ?? ta.suggestedMark ?? 0;
      return ta;
    });

    questions.forEach(q => { theoryTotalMarks += q.maxMarks; });

    const allMarked = result.theoryAnswers.every(ta => ta.marked);

    if (allMarked && theoryTotalMarks > 0) {
      // Recalculate final score including theory
      const mcqQs = await Question.find({ exam: result.exam._id, type: 'mcq' });
      const mcqTotal   = mcqQs.length;
      const mcqCorrect = mcqTotal > 0
        ? result.answers.filter((ans, i) => ans === mcqQs[i]?.correctOption).length : 0;
      const mcqScore   = mcqTotal > 0 ? (mcqCorrect / mcqTotal) * 100 : 0;
      const theoryPct  = (theoryEarned / theoryTotalMarks) * 100;

      result.score = mcqTotal === 0
        ? Math.round(theoryPct)
        : Math.round((mcqScore + theoryPct) / 2);
      result.passed        = result.score >= result.exam.passingScore;
      result.theoryPending = false;
    }

    await result.save();
    res.json(result);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.getMyResults = async (req, res) => {
  try {
    const Result = require("../models/Result");
    const results = await Result.find({ student: req.user._id })
      .populate("exam", "title passingScore duration")
      .sort({ submittedAt: -1 });
    res.json(results);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.getAllResults = async (req, res) => {
  try {
    const Result = require("../models/Result");
    const results = await Result.find()
      .populate("exam",    "title passingScore")
      .populate("student", "name email")
      .sort({ submittedAt: -1 });
    res.json(results);
  } catch (err) { res.status(500).json({ message: err.message }); }
};
