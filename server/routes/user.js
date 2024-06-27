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
        // Validate the request body against the registration schema
        const { error } = registrationSchema.validate(req.body);
        if (error) {
            return res.status(400).json({ error: error.details[0].message });
        }

        // Check if the email or username already exists in the database
        const existingUser = await User.findOne({
            $or: [{ email: req.body.email }, { username: req.body.username }],
        });
        if (existingUser) {
            return res.status(409).json({ error: 'Email or username already exists.' });
        }

        // Hash the password
        const hashedPassword = await bcrypt.hash(req.body.password, 10);

        // Create a new user
        const newUser = new User({
            email: req.body.email,
            username: req.body.username,
            password: hashedPassword,
        });

        // Save the new user to the database
        await newUser.save();

        // Return a success response
        return res.status(201).json({ message: 'User registered successfully.' });
    } catch (error) {
        // Handle any errors that occur during registration
        console.error('Error during registration:', error);
        return res.status(500).json({ error: 'Internal server error.' });
    }
});

router.post('/login', async (req, res) => {
    try {
        // Find the user by email
        const user = await User.findOne({ email: req.body.email });
        if (!user) {
            return res.status(401).json({ error: 'Invalid email or password.' });
        }

        // Compare the provided password with the stored password
        const passwordMatch = await bcrypt.compare(req.body.password, user.password);
        if (!passwordMatch) {
            return res.status(401).json({ error: 'Invalid email or password.' });
        }

        // Return a success response
        return res.status(200).json({ message: 'User logged in successfully.' });
    } catch (error) {
        // Handle any errors that occur during login
        console.error('Error during login:', error);
        return res.status(500).json({ error: 'Internal server error.' });
    }
});

module.exports = router;
