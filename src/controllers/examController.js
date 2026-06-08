exports.getExams = async (req, res) => {
  try {
    const Exam   = require("../models/Exam");
    const Result = require("../models/Result");
    const exams  = await Exam.find().populate("course", "title").sort({ createdAt: -1 });
    // Attach live submission count
    const data = await Promise.all(exams.map(async (e) => {
      const submissionCount = await Result.countDocuments({ exam: e._id });
      const obj = e.toJSON();
      return { ...obj, submissionCount };
    }));
    res.json(data);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.getExamById = async (req, res) => {
  try {
    const Exam     = require("../models/Exam");
    const Question = require("../models/Question");
    const exam = await Exam.findById(req.params.id).populate("course", "title");
    if (!exam) return res.status(404).json({ message: "Exam not found." });

    const now = new Date();
    if (now < new Date(exam.availableFrom))
      return res.status(403).json({ message: "Exam has not started yet.", blocked: "not_started" });
    if (now > new Date(exam.availableTo))
      return res.status(403).json({ message: "Exam has closed.", blocked: "ended" });

    const questions = await Question.find({ exam: exam._id });
    res.json({ ...exam.toJSON(), questions });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.createExam = async (req, res) => {
  try {
    const Exam     = require("../models/Exam");
    const Activity = require("../models/Activity");
    const { title, course, duration, passingScore, availableFrom, availableTo } = req.body;
    if (!title || !course || !duration || !passingScore || !availableFrom || !availableTo)
      return res.status(400).json({ message: "All fields are required." });
    const exam = await Exam.create({ title, course, duration, passingScore, availableFrom, availableTo });
    await Activity.create({ type: "exam_created", message: `Exam "${title}" was created` });
    res.status(201).json(exam);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.updateExam = async (req, res) => {
  try {
    const Exam = require("../models/Exam");
    const exam = await Exam.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!exam) return res.status(404).json({ message: "Exam not found." });
    res.json(exam);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.deleteExam = async (req, res) => {
  try {
    const Exam     = require("../models/Exam");
    const Question = require("../models/Question");
    const Result   = require("../models/Result");
    const exam = await Exam.findById(req.params.id);
    if (!exam) return res.status(404).json({ message: "Exam not found." });
    await Question.deleteMany({ exam: exam._id });
    await Result.deleteMany({ exam: exam._id });
    await exam.deleteOne();
    res.json({ message: "Exam and related data deleted." });
  } catch (err) { res.status(500).json({ message: err.message }); }
};