exports.getCourses = async (req, res) => {
  try {
    const Course = require("../models/Course");
    const Exam   = require("../models/Exam");
    const courses = await Course.find().sort({ createdAt: -1 });
    const data = await Promise.all(courses.map(async (c) => {
      const examCount = await Exam.countDocuments({ course: c._id });
      return { ...c.toJSON(), enrolledCount: 0, examCount };
    }));
    res.json(data);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.createCourse = async (req, res) => {
  try {
    const Course   = require("../models/Course");
    const Activity = require("../models/Activity");
    const { title, description } = req.body;
    if (!title || !description)
      return res.status(400).json({ message: "Title and description are required." });
    const course = await Course.create({ title, description });
    await Activity.create({ type: "course_created", message: `Course "${title}" was created` });
    res.status(201).json(course);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.updateCourse = async (req, res) => {
  try {
    const Course = require("../models/Course");
    const course = await Course.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!course) return res.status(404).json({ message: "Course not found." });
    res.json(course);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.deleteCourse = async (req, res) => {
  try {
    const Course = require("../models/Course");
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ message: "Course not found." });
    await course.deleteOne();
    res.json({ message: "Course deleted." });
  } catch (err) { res.status(500).json({ message: err.message }); }
};