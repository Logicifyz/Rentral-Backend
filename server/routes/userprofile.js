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
        email: Joi.string().email().required().messages({
            'string.empty': 'Email is required.',
            'string.email': 'Email must be a valid email address.'
        }),
        username: Joi.string().alphanum().min(3).max(30).required().messages({
            'string.empty': 'Username is required.',
            'string.alphanum': 'Username must only contain alpha-numeric characters.',
            'string.min': 'Username must be at least 3 characters long.',
            'string.max': 'Username must be at most 30 characters long.'
        }),
        birthdate: Joi.date().required().messages({
            'date.base': 'Birthdate must be a valid date.',
            'any.required': 'Birthdate is required.'
        }),
        gender: Joi.string().valid('male', 'female', 'other').required().messages({
            'any.only': 'Gender must be one of [male, female, other].',
            'any.required': 'Gender is required.'
        }),
        community: Joi.string().max(50).required().messages({
            'string.empty': 'Community is required.',
            'string.max': 'Community must be at most 50 characters long.'
        }),
        phoneNumber: Joi.string().max(15).required().min(8).messages({
            'string.empty': 'Phone number is required.',
            'string.max': 'Phone number must be at most 15 characters long.',
            'string.min': 'Phone number must be at least 8 characters long.'
        }),
        firstName: Joi.string().max(50).required().messages({
            'string.empty': 'First name is required.',
            'string.max': 'First name must be at most 50 characters long.'
        }),
        lastName: Joi.string().max(50).required().messages({
            'string.empty': 'Last name is required.',
            'string.max': 'Last name must be at most 50 characters long.'
        }),
        bio: Joi.string().allow("",null).optional().messages({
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