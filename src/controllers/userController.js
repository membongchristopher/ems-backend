exports.getUsers = async (req, res) => {
  try {
    const User = require("../models/User");
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.json(users);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.createUser = async (req, res) => {
  try {
    const User     = require("../models/User");
    const Activity = require("../models/Activity");
    const { name, email, password, role, status } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ message: "Name, email and password are required." });
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: "Email already in use." });
    const user = await User.create({ name, email, password, role: role||"student", status: status||"active" });
    await Activity.create({ type: "user_registered", message: `${name} was added as a ${role||"student"}` });
    res.status(201).json(user);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.updateUser = async (req, res) => {
  try {
    const User = require("../models/User");
    const { name, email, password, role, status } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found." });
    if (name)   user.name   = name;
    if (email)  user.email  = email;
    if (role)   user.role   = role;
    if (status) user.status = status;
    if (password && password.trim()) user.password = password;
    await user.save();
    res.json(user);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.deleteUser = async (req, res) => {
  try {
    const User = require("../models/User");
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found." });
    await user.deleteOne();
    res.json({ message: "User deleted." });
  } catch (err) { res.status(500).json({ message: err.message }); }
};