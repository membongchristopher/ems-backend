exports.getQuestions = async (req, res) => {
  try {
    const Question = require("../models/Question");
    const questions = await Question.find().populate("exam", "title").sort({ createdAt: -1 });
    res.json(questions);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.createQuestion = async (req, res) => {
  try {
    const Question = require("../models/Question");
    const { text, type, options, correctOption, keywords, maxMarks, difficulty, category, exam } = req.body;

    if (!text || !category)
      return res.status(400).json({ message: "Question text and category are required." });

    if (type === 'mcq' || !type) {
      if (!options || options.length !== 4)
        return res.status(400).json({ message: "MCQ questions require exactly 4 options." });
      if (correctOption === undefined)
        return res.status(400).json({ message: "Correct option is required for MCQ." });
    }

    const question = await Question.create({
      text, type: type || 'mcq',
      options:       type === 'theory' ? [] : options,
      correctOption: type === 'theory' ? 0 : correctOption,
      keywords:      type === 'theory' ? (keywords || []) : [],
      maxMarks:      type === 'theory' ? (maxMarks || 10) : 0,
      difficulty, category,
      exam: exam || null,
    });
    res.status(201).json(question);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.updateQuestion = async (req, res) => {
  try {
    const Question = require("../models/Question");
    const question = await Question.findByIdAndUpdate(
      req.params.id, req.body, { new: true, runValidators: true }
    );
    if (!question) return res.status(404).json({ message: "Question not found." });
    res.json(question);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.deleteQuestion = async (req, res) => {
  try {
    const Question = require("../models/Question");
    const question = await Question.findById(req.params.id);
    if (!question) return res.status(404).json({ message: "Question not found." });
    await question.deleteOne();
    res.json({ message: "Question deleted." });
  } catch (err) { res.status(500).json({ message: err.message }); }
};
