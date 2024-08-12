const nodemailer = require('nodemailer');
require('dotenv').config();
const crypto = require('crypto');
const { User } = require('../models');

// Function to generate a random verification code
const sendVerificationEmail = async (user) => {
    // Generate a verification token
    const userId = user.userID;
    const token = crypto.randomBytes(20).toString('hex');
    const verificationLink = `http://localhost:5173/verify-email/${token}`;
    // Save the token and userId to the database or cache
    await User.update({ verificationToken: token }, { where: { userID: userId } });

    // Send email
    const transporter = nodemailer.createTransport({
        service: 'Gmail',
        auth: {
            user: process.env.EMAIL,
            pass: process.env.EMAIL_PASSWORD
        }
    });
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: user.email,
        subject: 'Verify your email address',
        text: `Please verify your email by clicking the following link: ${verificationLink}`
    };

    await transporter.sendMail(mailOptions);
};


// Function to send a password reset email
async function sendPasswordResetEmail(user, token) {
    const resetLink = `http://localhost:5173/resetpassword/${token}`;
    
    // Configure your email transport
    const transporter = nodemailer.createTransport({
        service: 'Gmail',
        auth: {
            user: process.env.EMAIL, // Your Gmail email address
            pass: process.env.EMAIL_PASSWORD // Your Gmail password or App Password
        },
    });
    
    const mailOptions = {
        from: process.env.EMAIL,
        to: user.email,
        subject: 'Password Reset',
        text: `You requested a password reset. Click the link to reset your password: ${resetLink}`,
    };

    await transporter.sendMail(mailOptions);
}

const sendReportSubmissionEmail = async (user, report) => {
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
        subject: 'Report Submitted Successfully',
        text: `Dear ${user.username},\n\nYour report with ID ${report.reportId} has been successfully submitted and is currently under review.\n\nThank you for your feedback.\n\nBest regards,\nRentral Team`
    };

    await transporter.sendMail(mailOptions);
};

const sendReportResolvedEmail = async (user, report) => {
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
        subject: 'Report Resolved',
        text: `Dear ${user.username},\n\nYour report with ID ${report.reportId} has been resolved.\n\nThank you for your patience.\n\nBest regards,\nRentral Team`
    };

    await transporter.sendMail(mailOptions);
};

const sendRedemptionEmail = async (user, reward) => {
    const voucherCode = crypto.randomBytes(6).toString('hex').toUpperCase(); // Generate a random voucher code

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
        subject: 'Reward Redemption Confirmation',
        text: `Dear Valud Customer of Rentral,\n\nCongratulations! You have successfully redeemed the reward: ${reward.name}.\n\nYour voucher code is: ${voucherCode}\n\nPlease keep this code safe as you will need it to claim your reward.\n\nThank you for choosing our service.\n\nHappy Renting!\n\nBest regards,\nRentral`
    };

    await transporter.sendMail(mailOptions);
};

module.exports = {
    sendVerificationEmail,
    sendPasswordResetEmail,
    sendReportSubmissionEmail,
    sendReportResolvedEmail,
    sendRedemptionEmail
};
