const express = require('express');
const router = express.Router();
const { User } = require('../models');
const { sendPasswordResetEmail } = require('../middlewares/emailservice');
const bcrypt = require('bcrypt');
const Joi = require('joi');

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

        await sendPasswordResetEmail(user);
        res.status(200).json({ message: 'Password reset verification code sent successfully' });
    } catch (error) {
        console.error('Error initiating password reset:', error);
        res.status(500).json({ message: 'Failed to initiate password reset' });
    }
});

// Endpoint for verifying the code
router.post('/verifyresetcode', async (req, res) => {
    try {
        const { email, code } = req.body;
        const user = await User.findOne({ where: { email } });
        

        if (!user || user.resetVerificationCode !== code) {
            return res.status(400).json({ message: 'Invalid verification code' });
        }

        res.status(200).json({ message: 'Verification code is valid' });
    } catch (error) {
        console.error('Error verifying reset code:', error);
        res.status(500).json({ message: 'Failed to verify reset code' });
    }
});

// Endpoint for resetting the password
router.post('/resetpassword', async (req, res) => {
    try {
        const { email, newPassword } = req.body;
        const user = await User.findOne({ where: { email } });

        await resetPasswordSchema.validateAsync({ newPassword }, { abortEarly: false });

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedPassword;
        user.resetVerificationCode = null;
        await user.save();

        res.status(200).json({ message: 'Password reset successfully' });
    } catch (error) {
        console.error('Error resetting password:', error);
        res.status(500).json({ message: 'Failed to reset password' });
    }
});

module.exports = router;
