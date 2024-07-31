// routes/auth.js (or wherever you handle authentication)
const express = require('express');
const router = express.Router();
const { User } = require('../models');
const { sendPasswordResetEmail } = require('../middlewares/emailservice');
const bcrypt = require('bcrypt');
const Joi = require('joi');
const crypto = require('crypto');
const { Op } = require('sequelize'); // Import Op from sequelize

const resetPasswordSchema = Joi.object({
    newPassword: Joi.string().min(8).required().messages({
        'string.empty': 'Password is required.',
        'string.min': 'Password must be at least 8 characters long.'
    })
});

// Endpoint for initiating password reset
router.post('/forgotpassword', async (req, res) => {
    try {
        const { email } = req.body;
        const user = await User.findOne({ where: { email } });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Generate a reset token and set an expiry time
        const resetToken = crypto.randomBytes(32).toString('hex');
        const tokenExpiry = Date.now() + 3600000; // 1 hour from now

        user.resetToken = resetToken;
        user.tokenExpiry = tokenExpiry;
        await user.save();

        // Send the reset email
        await sendPasswordResetEmail(user, resetToken);
        res.status(200).json({ message: 'Password reset email sent successfully' });
    } catch (error) {
        console.error('Error initiating password reset:', error);
        res.status(500).json({ message: 'Failed to initiate password reset' });
    }
});

// Endpoint for resetting the password
router.post('/resetpassword', async (req, res) => {
    try {
        const { token, newPassword } = req.body;

        const user = await User.findOne({ where: { resetToken: token, tokenExpiry: { [Op.gt]: Date.now() } } });

        await resetPasswordSchema.validateAsync({ newPassword }, { abortEarly: false });

        if (!user) {
            return res.status(400).json({ message: 'Invalid or expired reset token' });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedPassword;
        user.resetToken = null;
        user.tokenExpiry = null;
        await user.save();

        res.status(200).json({ message: 'Password reset successfully' });
    } catch (error) {
        console.error('Error resetting password:', error);
        res.status(500).json({ message: 'Failed to reset password' });
    }
});

module.exports = router;
