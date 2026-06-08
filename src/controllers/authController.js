const jwt        = require("jsonwebtoken");
const crypto     = require("crypto");

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });

// POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const User = require("../models/User");
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: "Email and password are required." });
    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password)))
      return res.status(401).json({ message: "Invalid email or password." });
    if (user.status === "inactive")
      return res.status(403).json({ message: "Your account is inactive. Contact the admin." });
    const token = signToken(user._id);
    res.json({ token, user });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// GET /api/auth/verify
exports.verify = async (req, res) => {
  res.json({ user: req.user });
};

// POST /api/auth/change-password  (logged in user changes own password)
exports.changePassword = async (req, res) => {
  try {
    const User = require("../models/User");
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword)
      return res.status(400).json({ message: "Current and new password are required." });
    if (newPassword.length < 4)
      return res.status(400).json({ message: "New password must be at least 4 characters." });

    const user = await User.findById(req.user._id);
    if (!(await user.matchPassword(currentPassword)))
      return res.status(401).json({ message: "Current password is incorrect." });

    user.password = newPassword;
    await user.save();

    // Send confirmation email
    try {
      const { sendPasswordChanged } = require("../services/emailService");
      await sendPasswordChanged(user.email, user.name);
    } catch (emailErr) {
      console.warn("Email send failed:", emailErr.message);
    }

    res.json({ message: "Password changed successfully." });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// POST /api/auth/forgot-password  (request reset code)
exports.forgotPassword = async (req, res) => {
  try {
    const User       = require("../models/User");
    const ResetToken = require("../models/ResetToken");
    const { sendResetCode } = require("../services/emailService");

    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required." });

    const user = await User.findOne({ email });
    // Always return success so we don t reveal if email exists
    if (!user) return res.json({ message: "If that email exists, a reset code has been sent." });

    // Generate 6-digit code
    const code = crypto.randomInt(100000, 999999).toString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    // Delete any existing tokens for this user
    await ResetToken.deleteMany({ user: user._id });

    // Save new token
    await ResetToken.create({ user: user._id, code, expiresAt });

    // Send email
    await sendResetCode(user.email, user.name, code);

    res.json({ message: "If that email exists, a reset code has been sent." });
  } catch (err) {
    console.error("Forgot password error:", err);
    res.status(500).json({ message: "Failed to send reset code. Check email configuration." });
  }
};

// POST /api/auth/reset-password  (submit code + new password)
exports.resetPassword = async (req, res) => {
  try {
    const User       = require("../models/User");
    const ResetToken = require("../models/ResetToken");
    const { sendPasswordChanged } = require("../services/emailService");

    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword)
      return res.status(400).json({ message: "Email, code and new password are required." });
    if (newPassword.length < 4)
      return res.status(400).json({ message: "Password must be at least 4 characters." });

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "Invalid request." });

    const tokenDoc = await ResetToken.findOne({
      user:  user._id,
      code,
      used:  false,
    });

    if (!tokenDoc)
      return res.status(400).json({ message: "Invalid reset code." });
    if (tokenDoc.expiresAt < new Date())
      return res.status(400).json({ message: "Reset code has expired. Request a new one." });

    // Update password
    user.password = newPassword;
    await user.save();

    // Mark token as used
    tokenDoc.used = true;
    await tokenDoc.save();

    // Send confirmation email
    try { await sendPasswordChanged(user.email, user.name); } catch {}

    res.json({ message: "Password reset successfully. You can now log in." });
  } catch (err) { res.status(500).json({ message: err.message }); }
};