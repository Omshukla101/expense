const { BrevoClient } = require('@getbrevo/brevo');
const User = require('../utils/userutil'); 

const brevo = new BrevoClient({
  apiKey: process.env.BREVO_API_KEY,
});

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    // Optional: verify the email belongs to a registered user
    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(404).json({ message: 'User not found with this email' });
    }

    const result = await brevo.transactionalEmails.sendTransacEmail({
      subject: 'Reset Your Password',
      htmlContent: `
        <h2>Password Reset Request</h2>
        <p>We received a request to reset your password.</p>
        <p>This is a dummy reset email for testing your Forgot Password flow.</p>
      `,
      sender: {
        name: 'Expense Tracker Support',
        email: process.env.BREVO_SENDER_EMAIL,
      },
      to: [{ email }],
    });

    console.log('Brevo messageId:', result.messageId);
    return res.status(200).json({ message: 'Password reset email sent successfully' });
  } catch (err) {
    console.error('Forgot password error:', err.body || err.message);
    return res.status(500).json({ message: 'Failed to send reset email' });
  }
};