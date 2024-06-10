const bcrypt = require('bcrypt');
const { User } = require('../models');
const express = require('express');
const router = express.Router();
const Joi = require('joi');

const registrationSchema = Joi.object({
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
    password: Joi.string().min(8).required().messages({
        'string.empty': 'Password is required.',
        'string.min': 'Password must be at least 6 characters long.'
    }),
});

router.post('/register', async (req, res) => {
    try {
        // Validate request data against the schema
        const data = await registrationSchema.validateAsync(req.body, { abortEarly: false });

        // Destructure the validated data
        const { email, username, password } = data;
        
        let user = await User.findOne({
            where: { email: data.email }
        });
        if (user) {
            res.status(400).json({ message: "Email already exists." });
            return;
        }

        // Hash the password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Combine hashed password with other user data
        const newUser = await User.create({ email, username, password: hashedPassword });

        // Respond with success message
        res.status(201).json({
            message: `User with email ${newUser.email} registered successfully.`,
        });
    } catch (error) {
        // Handle validation errors
        const errorMessages = error.details.map(detail => detail.message);
        res.status(400).json({ message: 'Validation error', errors: errorMessages });
    }
});

module.exports = router;