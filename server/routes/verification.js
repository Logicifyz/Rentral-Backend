const bcrypt = require('bcrypt');
const { User } = require('../models');
const express = require('express');
const router = express.Router();
const Joi = require('joi');
const jwt = require('jsonwebtoken');
const { validateToken } = require('../middlewares/auth');
const { UserDetails } = require('../models');
const { sequelize } = require('../models');
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const { sendVerificationEmail } = require('../middlewares/emailservice');

const verificationSchema = Joi.object({
    verificationCode: Joi.string().length(6).required().messages({
        'string.empty': 'Verification code is required.',
        'string.length': 'Verification code must be 6 digits long.'
    })
});

router.post('/verification', async (req, res) => {
    try {
        const { verificationCode } = await verificationSchema.validateAsync(req.body, { abortEarly: false });

        const user = await User.findOne({
            where: { verificationCode }
        });

        if (!user) {
            res.status(400).json({ message: 'Invalid verification code' });
            return;
        }

        user.verified = true;
        user.verificationCode = null;
        user.verificationCodeSentAt = null;
        await user.save();

        res.status(200).json({ message: 'User successfully verified' });
    } catch (error) {
        if (error.isJoi) {
            const errorMessages = error.details.map(detail => detail.message);
            res.status(400).json({ message: 'Validation error', errors: errorMessages });
        } else {
            res.status(500).json({ message: (error.message) });
        }
    }
});

router.post('/cancelverification', async (req, res) => {
    try {
        const { userId } = req.body; // Adjusted from userID to userId
        console.log("reqbody:", req.body);
        console.log(userId);

        const user = await User.findOne({ where: { userID: userId } }); // Adjusted from userID to id

        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        user.verificationCode = null;
        user.verificationCodeSentAt = null;
        await user.save();

        res.status(200).json({ message: 'Verification code canceled successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Failed to cancel verification code', error: error.message });
    }
});


router.get("/auth", validateToken, (req, res) => {
    let userInfo = {
        id: req.user.id,
        email: req.user.email,
        name: req.user.username,
        role: req.user.role
    };
    res.json({
        user: userInfo
    });
});

module.exports = router;
