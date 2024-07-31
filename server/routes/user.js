const bcrypt = require('bcrypt'); // Import bcrypt for hashing passwords
const { User, Session, UserDetails } = require('../models'); // Import User, Session, and UserDetails models
const express = require('express'); // Import Express framework
const router = express.Router(); // Create a new router instance
const Joi = require('joi'); // Import Joi for input validation
const jwt = require('jsonwebtoken'); // Import JWT for token generation
const { validateToken } = require('../middlewares/auth'); // Import token validation middleware
const { sendVerificationEmail } = require('../middlewares/emailservice'); // Import email service for sending verification emails
const { sequelize } = require('../models'); // Import sequelize for transaction management

// Define the registration schema using Joi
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
        'string.min': 'Password must be at least 8 characters long.'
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
    phoneNumber: Joi.string().max(15).required().messages({
        'string.empty': 'Phone number is required.',
        'string.max': 'Phone number must be at most 15 characters long.'
    }),
    firstName: Joi.string().max(50).required().messages({
        'string.empty': 'First name is required.',
        'string.max': 'First name must be at most 50 characters long.'
    }),
    lastName: Joi.string().max(50).required().messages({
        'string.empty': 'Last name is required.',
        'string.max': 'Last name must be at most 50 characters long.'
    }),
    bio: Joi.string().optional().messages({
        'string.base': 'Bio must be a string.'
    }),
});

// Login route
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Find user by email
        const user = await User.findOne({
            where: { email }
        });
        if (!user) {
            res.status(401).json({ message: 'Invalid email or password' });
            return;
        }

        // Check if the password is valid
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            res.status(401).json({ message: 'Invalid email or password' });
            return;
        }

        // User information
        let user_info = {
            userID: user.userID,
            email: user.email,
            username: user.username,
            role: user.role,
            verified: user.verified
        }

        // Send verification email if not verified
        if (!user.verified) {
            await sendVerificationEmail(user);
            console.log('User verification status:', user.verified);
        }

        // Generate JWT token
        const token = jwt.sign(
            { userID: user.userID, email: user.email, username: user.username, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        // Store session in the database
        await Session.create({
            session_id: token,
            user_id: user.userID,
            expires_at: new Date(Date.now() + 3600 * 1000) // 1 hour from now
        });

        // Respond with token and user info
        res.status(200).json({
            token: token,
            message: 'Login successful',
            user: user_info
        });

    } catch (error) {
        console.error('Error during login:', error); // Add detailed error logging
        res.status(500).json({ message: error.message });
    }
});

// Register route
router.post('/register', async (req, res) => {
    const transaction = await sequelize.transaction();
    try {
        // Validate request data against the schema
        const data = await registrationSchema.validateAsync(req.body, { abortEarly: false });

        // Destructure the validated data
        const { email, username, password, birthdate, gender, community, phoneNumber, firstName, lastName, bio } = data;

        // Check if user already exists
        let user = await User.findOne({
            where: { email },
            transaction
        });
        if (user) {
            await transaction.rollback();
            res.status(400).json({ message: "Email already exists." });
            return;
        }

        // Hash the password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create new user
        const newUser = await User.create({ email, username, password: hashedPassword, role: "user", verified: false }, { transaction });

        // Create associated user details
        await UserDetails.create({
            userID: newUser.userID,
            email,
            birthdate,
            gender,
            community,
            phoneNumber,
            firstName,
            lastName,
            bio,
        }, { transaction });

        // Commit the transaction
        await transaction.commit();

        // User information
        const userInfo = {
            userID: newUser.userID,
            email: newUser.email,
            username: newUser.username,
            role: newUser.role
        };

        // Respond with success message
        res.status(201).json({
            message: `User with email ${newUser.email} registered successfully.`,
            user: userInfo
        });
    } catch (error) {
        // Rollback the transaction in case of an error
        await transaction.rollback();

        if (error.isJoi) {
            // Handle validation errors
            const errorMessages = error.details.map(detail => detail.message);
            res.status(400).json({ message: 'Validation error', errors: errorMessages });
        } else {
            console.error('Error during registration:', error); // Add detailed error logging
            // Handle other errors
            res.status(500).json({ message: error.message });
        }
    }
});

// Authentication route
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

// Get all users route
router.get('/', validateToken, async (req, res) => {
    try {
        const users = await User.findAll({
            attributes: ['id', 'username', 'email']
        });

        res.json(users);
    } catch (error) {
        console.error('Error fetching users:', error); // Add detailed error logging
        res.status(500).json({ message: error.message });
    }
});

module.exports = router; // Export the router
