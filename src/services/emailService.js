const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

exports.sendResetCode = async (toEmail, userName, code) => {
  const mailOptions = {
    from: `"EMS System" <${process.env.EMAIL_USER}>`,
    to:   toEmail,
    subject: "EMS Password Reset Code",
    html: `
      <div style="font-family:Segoe UI,sans-serif;max-width:480px;margin:0 auto;background:#f8fafc;padding:32px;border-radius:12px;">
        <div style="background:#2563eb;padding:20px 24px;border-radius:8px;margin-bottom:24px;">
          <h1 style="color:#fff;margin:0;font-size:1.4rem;">EMS - Exam Management System</h1>
        </div>
        <h2 style="color:#0f172a;margin:0 0 8px;">Password Reset Request</h2>
        <p style="color:#64748b;margin:0 0 24px;">Hello <strong>${userName}</strong>, use the code below to reset your password. It expires in <strong>15 minutes</strong>.</p>
        <div style="background:#fff;border:2px dashed #2563eb;border-radius:10px;padding:24px;text-align:center;margin-bottom:24px;">
          <p style="margin:0 0 8px;color:#64748b;font-size:0.85rem;">Your reset code</p>
          <h1 style="margin:0;color:#2563eb;font-size:2.5rem;letter-spacing:8px;font-weight:800;">${code}</h1>
        </div>
        <p style="color:#94a3b8;font-size:0.8rem;margin:0;">If you did not request this, ignore this email.</p>
      </div>
    `,
  };
  await transporter.sendMail(mailOptions);
};

exports.sendPasswordChanged = async (toEmail, userName) => {
  const mailOptions = {
    from: `"EMS System" <${process.env.EMAIL_USER}>`,
    to:   toEmail,
    subject: "EMS Password Changed Successfully",
    html: `
      <div style="font-family:Segoe UI,sans-serif;max-width:480px;margin:0 auto;background:#f8fafc;padding:32px;border-radius:12px;">
        <div style="background:#2563eb;padding:20px 24px;border-radius:8px;margin-bottom:24px;">
          <h1 style="color:#fff;margin:0;font-size:1.4rem;">EMS - Exam Management System</h1>
        </div>
        <h2 style="color:#0f172a;margin:0 0 8px;">Password Changed</h2>
        <p style="color:#64748b;margin:0;">Hello <strong>${userName}</strong>, your password has been changed successfully. If you did not make this change, contact your admin immediately.</p>
      </div>
    `,
  };
  await transporter.sendMail(mailOptions);
};