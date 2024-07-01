// src/routes/reviewFormRouter.js
const express = require('express');
const router = express.Router();
const reviewSchema = require('../models/Review');

// Get all reviews
router.get('/', async (req, res) => {
    try {
        const reviews = await reviewSchema.find();
        res.json(reviews);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get one review
router.get('/:id', getReview, (req, res) => {
    res.json(res.review);
});

// Create one review
router.post('/', async (req, res) => {
    const review = new reviewSchema({
        id: req.body.id,
        reviewer_id: req.body.reviewer_id,
        reviewed_id: req.body.reviewed_id,
        reviewed_type: req.body.reviewed_type,
        rating: req.body.rating,
        title: req.body.title,
        description: req.body.description
    });

    try {
        const newReview = await review.save();
        res.status(201).json(newReview);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Update one review
router.patch('/:id', getReview, async (req, res) => {
    if (req.body.reviewer_id != null) {
        res.review.reviewer_id = req.body.reviewer_id;
    }
    if (req.body.reviewed_id != null) {
        res.review.reviewed_id = req.body.reviewed_id;
    }
    if (req.body.reviewed_type != null) {
        res.review.reviewed_type = req.body.reviewed_type;
    }
    if (req.body.rating != null) {
        res.review.rating = req.body.rating;
    }
    if (req.body.title != null) {
        res.review.title = req.body.title;
    }
    if (req.body.description != null) {
        res.review.description = req.body.description;
    }

    try {
        const updatedReview = await res.review.save();
        res.json(updatedReview);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Delete one review
router.delete('/:id', getReview, async (req, res) => {
    try {
        await res.review.remove();
        res.json({ message: 'Deleted Review' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

async function getReview(req, res, next) {
    let review;
    try {
        review = await reviewSchema.findById(req.params.id);
        if (review == null) {
            return res.status(404).json({ message: 'Cannot find review' });
        }
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }

    res.review = review;
    next();
}

module.exports = router;