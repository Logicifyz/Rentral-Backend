const express = require('express');
const router = express.Router();
const { Review } = require('../models');

// Get all reviews
router.get('/', async (req, res) => {
  try {
    const reviews = await Review.findAll();
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving reviews', error: error.message });
  }
});

// Get a single review
router.get('/:reviewID', async (req, res) => {
  try {
    const review = await Review.findByPk(req.params.reviewID);
    if (review) {
      res.json(review);
    } else {
      res.status(404).json({ message: 'Review not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving review', error: error.message });
  }
});

// Create a new review
router.post('/', async (req, res) => {
  try {
    const newReview = await Review.create(req.body);
    res.status(201).json(newReview);
  } catch (error) {
    res.status(400).json({ message: 'Error creating review', error: error.message });
  }
});

// Update a review
router.put('/:reviewID', async (req, res) => {
  try {
    const [updated] = await Review.update(req.body, {
      where: { reviewID: req.params.reviewID }
    });
    if (updated) {
      const updatedReview = await Review.findByPk(req.params.reviewID);
      res.json(updatedReview);
    } else {
      res.status(404).json({ message: 'Review not found' });
    }
  } catch (error) {
    res.status(400).json({ message: 'Error updating review', error: error.message });
  }
});

// Delete a review
router.delete('/:reviewID', async (req, res) => {
  try {
    const deleted = await Review.destroy({
      where: { reviewID: req.params.reviewID }
    });
    if (deleted) {
      res.status(204).send();
    } else {
      res.status(404).json({ message: 'Review not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Error deleting review', error: error.message });
  }
});

module.exports = router;