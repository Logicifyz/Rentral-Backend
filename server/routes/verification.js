const bcrypt = require('bcrypt');
const { User } = require('../models');
const express = require('express');
const router = express.Router();
const Joi = require('joi');
const jwt = require('jsonwebtoken');
const { validateToken } = require('../middlewares/auth');
const { sendVerificationEmail } = require('../middlewares/emailservice');
const { Op } = require('sequelize');

// Define Joi validation schemas
const userIdSchema = Joi.object({
    userID: Joi.required() // Adjust according to your model's userID type
});

const tokenSchema = Joi.object({
    token: Joi.string().required()
});

// Endpoint to send verification link
router.post('/send-verification-link', async (req, res) => {
    console.log('Request to /send-verification-link received'); // Initial log
    console.log('Request body:', req.body); // Log request body

    // Validate request body
    const { error } = userIdSchema.validate(req.body);
    if (error) return res.status(400).json({ message: 'Invalid request data', error: error.details });

    try {
        const { userID } = req.body;
        console.log(`Received userID: ${userID}`); // Log received userID

        // Find user by ID
        const user = await User.findOne({ where: { userID } });

        if (!user) {
            console.log('User not found'); // Log if user not found
            return res.status(404).json({ message: 'User not found' });
        }

        console.log(`User found: ${user.email}`); // Log found user

        // Send verification email
        await sendVerificationEmail(user);
        console.log('Verification link sent'); // Log if verification link sent

        res.status(200).json({ message: 'Verification link sent' });
    } catch (error) {
        console.error('Error in send-verification-link:', error); // Detailed error logging
        res.status(500).json({ message: 'Failed to send verification link', error: error.message });
    }
});

// Endpoint to verify email
router.post('/verify-email', async (req, res) => {
    // Validate request body
    const { error } = tokenSchema.validate(req.body);
    if (error) return res.status(400).json({ message: 'Invalid request data', error: error.details });

    try {
        const { token } = req.body;

        // Find user by verification token
        const user = await User.findOne({ where: { verificationToken: token } });

        if (!user) {
            return res.status(400).json({ message: 'Invalid verification token' });
        }

        // Update user verification status
        user.verified = true;
        user.verificationToken = null;
        await user.save();

        res.status(200).json({ message: 'User successfully verified' });
    } catch (error) {
        console.error('Error in verify-email:', error); // Detailed error logging
        res.status(500).json({ message: 'Failed to verify user', error: error.message });
    }
});

// Endpoint to cancel verification
router.post('/cancel-verification', async (req, res) => {
    console.log('Request to /cancel-verification received'); // Initial log
    // Validate request body
    const { error } = userIdSchema.validate(req.body);
    if (error) return res.status(400).json({ message: 'Invalid request data', error: error.details });

    try {
        const { userID } = req.body;
        // Find user by ID
        const user = await User.findOne({ where: { userID } });

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Clear verification token
        user.verificationToken = null;
        await user.save();

        res.status(200).json({ message: 'Verification canceled' });
    } catch (error) {
        console.error('Error in cancel-verification:', error); // Detailed error logging
        res.status(500).json({ message: 'Failed to cancel verification', error: error.message });
    }
});

// Endpoint to get authenticated user info
router.get('/auth', validateToken, (req, res) => {
    const userInfo = {
        id: req.user.id,
        email: req.user.email,
        name: req.user.username,
        role: req.user.role
    };
    res.json({ user: userInfo });
});

module.exports = router;
