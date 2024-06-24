const bcrypt = require('bcrypt');
const { Review } = require('../models');
const express = require('express');
const router = express.Router();
const Joi = require('joi');

const reviewSchema = Joi.object({
    username: Joi.string().alphanum().min(3).max(30).required().messages({
        'string.empty': 'Username is required.',
        'string.alphanum': 'Username must only contain alpha-numeric characters.',
        'string.min': 'Username must be at least 3 characters long.',
        'string.max': 'Username must be at most 30 characters long.'
    }),
    stars: Joi.number().integer().min(1).max(5).required().messages({
        'number.empty': 'Stars is required.',
        'number.integer': 'Stars must be an integer.',
        'number.min': 'Stars must be at least 1.',
        'number.max': 'Stars must be at most 5.'
    }),
    description: Joi.string().max(1000).required().messages({
        'string.empty': 'Description is required.',
        'string.max': 'Description must be at most 1000 characters long.'
    }),
});

router.post('/add', async (req, res) => {
    try {
        // Validate request data against the schema
        const data = await reviewSchema.validateAsync(req.body, { abortEarly: false });

        // Destructure the validated data
        const { username, stars, description } = data;

        // Combine data with user id
        const newReview = await Review.create({ username, stars, description });

        // Respond with success message
        res.status(201).json({
            message: `Review with id ${newReview.id} added successfully.`,
        });
    } catch (error) {
        // Handle validation errors
        const errorMessages = error.details.map(detail => detail.message);
        res.status(400).json({ message: 'Validation error', errors: errorMessages });
    }
});

router.get('/all', async (req, res) => {
    try {
        const reviews = await Review.findAll();
        res.status(200).json(reviews);
    } catch (error) {
        res.status(500).json({ message: 'Internal server error' });
    }
}

);

router.get('/get/:id', async (req, res) => {
    try {
        const review = await Review.findByPk(req.params.id);
        if (review) {
            res.status(200).json(review);
        } else {
            res.status(404).json({ message: 'Review not found' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Internal server error' });
    }
}
);

router.put('/update/:id', async (req, res) => {
    try {
        // Validate request data against the schema
        const data = await reviewSchema.validateAsync(req.body, { abortEarly: false });

        // Destructure the validated data
        const { username, stars, description } = data;

        // Combine data with user id
        const review = await Review.findByPk(req.params.id);
        if (review) {
            review.username = username;
            review.stars = stars;
            review.description = description;
            await review.save();
            res.status(200).json({ message: 'Review updated successfully' });
        } else {
            res.status(404).json({ message: 'Review not found' });
        }
    } catch (error) {
        // Handle validation errors
        const errorMessages = error.details.map(detail => detail.message);
        res.status(400).json({ message: 'Validation error', errors: errorMessages });
    }
}
);

router.delete('/delete/:id', async (req, res) => {
    try {
        const review = await Review.findByPk(req.params.id);
        if (review) {
            await review.destroy();
            res.status(200).json({ message: 'Review deleted successfully' });
        } else {
            res.status(404).json({ message: 'Review not found' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Internal server error' });
    }
}
);


module.exports = router;
