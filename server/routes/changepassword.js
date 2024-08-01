const express = require('express');
const router = express.Router();
const { User } = require('../models');
const bcrypt = require('bcrypt');
const Joi = require('joi');
const jwt = require('jsonwebtoken'); // For JWT authentication

// Update schema to include oldPassword
const changepasswordschema = Joi.object({
    oldPassword: Joi.string().min(8).max(100).required().messages({
        'string.empty': 'Old password is required.',
        'string.min': 'Old password must be at least 8 characters long.',
        'string.max': 'Old password cannot be more than 100 characters long.'
    }),
    newPassword: Joi.string().min(8).max(100).required().messages({
        'string.empty': 'New password is required.',
        'string.min': 'New password must be at least 8 characters long.',
        'string.max': 'New password cannot be more than 100 characters long.'
    })
});

// Middleware to verify JWT and authenticate user
const authenticateJWT = (req, res, next) => {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ message: 'Access denied.' });

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ message: 'Invalid token.' });
        req.user = user;
        next();
    });
};

router.post('/changepassword', authenticateJWT, async (req, res) => {
    try {
        // Validate request body
        const { oldPassword, newPassword } = req.body;
        await changepasswordschema.validateAsync({ oldPassword, newPassword }, { abortEarly: false });

        // Find the user from the authenticated user
        const user = await User.findOne({ where: { userID: req.user.userID } });
        
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Verify the old password
        const isMatch = await bcrypt.compare(oldPassword, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Old password is incorrect' });
        }

        // Hash and update the new password
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedPassword;
        await user.save();

        res.status(200).json({ message: 'Password changed successfully' });
    } catch (error) {
        console.error('Error changing password:', error);
        res.status(500).json({ message: 'Failed to change password' });
    }
});

module.exports = router;
