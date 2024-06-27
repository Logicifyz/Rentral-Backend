const express = require('express');
const router = express.Router();
const Joi = require('joi');
const { UserDetails } = require('../models');
const { validateToken } = require('../middlewares/auth');
const { sequelize } = require('../models');
const { User } = require('../models');
const { userDetails } = require('../models');

// Define schema for updating profile
const updateProfileSchema = Joi.object({
    username: Joi.string().alphanum().min(3).max(30).optional(),
    email: Joi.string().email().optional().messages({
        'string.email': 'Email must be a valid email address.'
    }),
        
    birthdate: Joi.date().optional().messages({
        'date.base': 'Birthdate must be a valid date.',
    }),
    gender: Joi.string().valid('male', 'female', 'other').optional().messages({
        'any.only': 'Gender must be one of [male, female, other].',
    }),
    community: Joi.string().max(50).optional().messages({
        'string.max': 'Community must be at most 50 characters long.'
    }),
    phoneNumber: Joi.string().max(15).optional().messages({
        'string.max': 'Phone number must be at most 15 characters long.'
    }),
    firstName: Joi.string().max(50).optional().messages({
        'string.max': 'First name must be at most 50 characters long.'
    }),
    lastName: Joi.string().max(50).optional().messages({
        'string.max': 'Last name must be at most 50 characters long.'
    }),
    bio: Joi.string().optional().messages({
        'string.base': 'Bio must be a string.'
    }),
});

router.get('/profile', validateToken, async (req, res) => {
    try {
        const userDetails = await UserDetails.findOne({
            where: { email: req.user.email }
        });

        if (!userDetails) {
            return res.status(404).json({ message: 'User profile not found' });
        }

        res.status(200).json({
            user: {
                id: req.user.id,
                email: req.user.email,
                username: req.user.username,
                ...userDetails.dataValues
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


router.put('/profile', validateToken, async (req, res) => {
    try {
        const data = await updateProfileSchema.validateAsync(req.body, { abortEarly: false });

        // Update user details
        await UserDetails.update(data, {
            where: { email: req.user.email }
        });

        res.status(200).json({ message: 'Profile updated successfully' });
    } catch (error) {
        if (error.isJoi) {
            // Handle validation errors
            const errorMessages = error.details.map(detail => detail.message);
            res.status(400).json({ message: 'Validation error', errors: errorMessages });
        } 
        else {
            res.status(500).json({ message: error.message });
        }
    }
});

router.delete('/profile', validateToken, async (req, res) => {
    const transaction = await sequelize.transaction(); // Start a transaction

    try {
        // Delete user details associated with the user
        const user = await User.findOne({
            where: { email: req.user.email }
        });

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        await UserDetails.destroy({
            where: { email: req.user.email },
            transaction
        });

        await User.destroy({
            where: { email: req.user.email },
            transaction
        });

        await transaction.commit(); // Commit the transaction

        res.status(200).json({ message: 'Account deleted successfully' });
    } catch (error) {
        await transaction.rollback(); // Rollback the transaction on error
        res.status(500).json({ message: error.message });
    }
});
module.exports = router;