const nodemailer = require('nodemailer');
require('dotenv').config();

// Function to generate a random verification code
function generateVerificationCode() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

// Function to send a verification email
async function sendVerificationEmail(user) {
    const verificationCode = generateVerificationCode();
    user.verificationCode = verificationCode;
    user.verificationCodeSentAt = new Date();
    await user.save();

    try {
        const transporter = nodemailer.createTransport({
            service: 'Gmail', // Example: Use Gmail as the email service
            auth: {
                user: process.env.EMAIL, // Your Gmail email address
                pass: process.env.EMAIL_PASSWORD // Your Gmail password or App Password
            }
        });

        const mailOptions = {
            from: process.env.EMAIL, // Sender address
            to: user.email, // Recipient address (user's email)
            subject: 'Account Verification Code',
            text: `Your verification code is: ${verificationCode}` // Email content
        };

        // Send the email
        let info = await transporter.sendMail(mailOptions);
        console.log('Email sent:', info.response);
    } catch (error) {
        console.error('Error sending email:', error);
        throw new Error('Failed to send verification email.');
    }
}

// Function to send a password reset email
async function sendPasswordResetEmail(user) {
    const verificationCode = generateVerificationCode();
    user.resetVerificationCode = verificationCode;
    user.resetVerificationCodeSentAt = new Date();
    await user.save();

    try {
        const transporter = nodemailer.createTransport({
            service: 'Gmail',
            auth: {
                user: process.env.EMAIL,
                pass: process.env.EMAIL_PASSWORD
            }
        });

        const mailOptions = {
            from: process.env.EMAIL,
            to: user.email,
            subject: 'Password Reset Verification Code',
            text: `Your password reset code is: ${verificationCode}`
        };

        let info = await transporter.sendMail(mailOptions);
        console.log('Password reset email sent:', info.response);
    } catch (error) {
        console.error('Error sending password reset email:', error);
        throw new Error('Failed to send password reset email.');
    }
}

module.exports = {
    sendVerificationEmail,
    sendPasswordResetEmail
};
