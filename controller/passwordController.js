const { BrevoClient } = require("@getbrevo/brevo");
const { v4: uuidv4 } = require("uuid");
const bcrypt = require("bcrypt"); // use "bcryptjs" if that is what your signup uses
const User = require("../utils/userutil");
const ForgotPasswordRequest = require("../utils/forgotPasswordRequest");

const brevo = new BrevoClient({
  apiKey: process.env.BREVO_API_KEY,
});

// 1. POST /password/forgotpassword
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(404).json({ message: "User not found with this email" });
    }

    const id = uuidv4();
    await ForgotPasswordRequest.create({
      id,
      userId: user.id,
      isActive: true,
    });

    const resetUrl = `http://localhost:3000/password/resetpassword/${id}`;
    console.log("Password reset URL:", resetUrl); // lets you test directly even without email

    await brevo.transactionalEmails.sendTransacEmail({
      subject: "Reset Your Password",
      htmlContent: `
        <h2>Password Reset Request</h2>
        <p>Click the link below to reset your password:</p>
        <a href="${resetUrl}">${resetUrl}</a>
        <p>This link can only be used once.</p>
      `,
      sender: {
        name: "Expense Tracker Support",
        email: process.env.BREVO_SENDER_EMAIL,
      },
      to: [{ email }],
    });

    return res.status(200).json({ message: "Password reset link sent to your email" });
  } catch (err) {
    console.error("Forgot password error:", err.body || err.message);
    return res.status(500).json({ message: "Failed to process forgot password request" });
  }
};

// 2. GET /password/resetpassword/:id
exports.resetPassword = async (req, res) => {
  try {
    const { id } = req.params;

    const request = await ForgotPasswordRequest.findOne({
      where: { id, isActive: true },
    });

    if (!request) {
      return res
        .status(404)
        .send("<h2>This password reset link is invalid or has already been used.</h2>");
    }

    return res.status(200).send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Reset Password</title>
        </head>
        <body style="font-family: sans-serif; max-width: 400px; margin: 40px auto;">
          <h2>Set a New Password</h2>
          <form action="/password/updatepassword/${id}" method="POST">
            <label for="newpassword">New Password:</label><br />
            <input
              type="password"
              id="newpassword"
              name="newpassword"
              required
              minlength="6"
              style="width: 100%; padding: 8px; margin: 8px 0;"
            /><br />
            <button type="submit" style="padding: 8px 16px;">Update Password</button>
          </form>
        </body>
      </html>
    `);
  } catch (err) {
    console.error("Reset password form error:", err);
    return res.status(500).send("<h2>Something went wrong. Please try again.</h2>");
  }
};

// 3. POST /password/updatepassword/:id
exports.updatePassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { newpassword } = req.body;

    if (!newpassword || newpassword.trim().length < 6) {
      return res.status(400).send("<h2>Password must be at least 6 characters.</h2>");
    }

    const request = await ForgotPasswordRequest.findOne({
      where: { id, isActive: true },
    });

    if (!request) {
      return res
        .status(400)
        .send("<h2>This reset link is invalid or has already been used.</h2>");
    }

    const user = await User.findByPk(request.userId);
    if (!user) {
      return res.status(404).send("<h2>User not found.</h2>");
    }

    const hashedPassword = await bcrypt.hash(newpassword, 10);

    await ForgotPasswordRequest.sequelize.transaction(async (t) => {
      await user.update({ password: hashedPassword }, { transaction: t });
      await request.update({ isActive: false }, { transaction: t });
    });

    return res.status(200).send(`
      <h2>Password updated successfully!</h2>
      <p>You can now log in with your new password.</p>
      <a href="/login.html">Go to Login</a>
    `);
  } catch (err) {
    console.error("Update password error:", err);
    return res.status(500).send("<h2>Failed to update password.</h2>");
  }
};