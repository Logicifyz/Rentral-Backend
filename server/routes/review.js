const bcrypt = require('bcrypt');
const { Review } = require('../models');
const express = require('express');
const router = express.Router();
const Joi = require('joi');

const reviewSchema = Joi.object({
    username: Joi.string().required(),
    stars: Joi.number().required().min(1).max(5),
    description: Joi.string().required()
});

router.get('/', async (req, res) => {
    const reviews = await Review.findAll();
    res.json(reviews);
});

router.get('/:id', async (req, res) => {
    const id = req.params.id;
    const review = await Review.findByPk(id);
    if (review) {
        res.json(review);
    } else {
        res.status(404).json({ message: 'Review not found' });
    }
});

router.post('/', async (req, res) => {
    const { username, stars, description } = req.body;
    const { error } = reviewSchema.validate({ username, stars, description });
    if (error) {
        return res.status(400).json({ message: error.details[0].message });
    }
    try {
        const newReview = await Review.create({ username, stars, description });
        res.json(newReview);
    } catch (error) {
        res.status(400).json({ message: 'Error creating review' });
    }
});

router.put('/:id', async (req, res) => {
    const id = req.params.id;
    const { username, stars, description } = req.body;
    const { error } = reviewSchema.validate({ username, stars, description });
    if (error) {
        return res.status(400).json({ message: error.details[0].message });
    }
    const review = await Review.findByPk(id);
    if (review) {
        review.username = username;
        review.stars = stars;
        review.description = description;
        await review.save();
        res.json(review);
    } else {
        res.status(404).json({ message: 'Review not found' });
    }
});

router.delete('/:id', async (req, res) => {
    const id = req.params.id;
    const review = await Review.findByPk(id);
    if (review) {
        await review.destroy();
        res.json({ message: 'Review deleted' });
    } else {
        res.status(404).json({ message: 'Review not found' });
    }
});

module.exports = router;