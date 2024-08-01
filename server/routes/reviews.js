const express = require('express');
const router = express.Router();
const { Review, User, Item } = require('../models');

// Middleware for validating the review data
const validateReview = (req, res, next) => {
  const { image } = req.body;
  if (image && !/^data:image\/[a-z]+;base64,/.test(image)) {
    return res.status(400).json({ message: 'Invalid image format' });
  }
  next();
};

// Get all reviews
router.get('/reviews', async (req, res) => {
  try {
    const reviews = await Review.findAll({
      include: [User, Item]
    });
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving reviews', error: error.message });
  }
});

// Get a single review
router.get('/reviews/:reviewID', async (req, res) => {
  try {
    const review = await Review.findByPk(req.params.reviewID, {
      include: [User, Item]
    });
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
router.post('/reviews', validateReview, async (req, res) => {
  try {
    const newReview = await Review.create({
      ...req.body,
      image: req.body.image // This should be the base64 string
    });
    res.status(201).json(newReview);
  } catch (error) {
    res.status(400).json({ message: 'Error creating review', error: error.message });
  }
});

// Update a review
router.put('/reviews/:reviewID', validateReview, async (req, res) => {
  try {
    const review = await Review.findByPk(req.params.reviewID);

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    const [updated] = await Review.update({
      ...req.body,
      image: req.body.image // This should be the base64 string
    }, {
      where: { reviewID: req.params.reviewID }
    });

    if (updated) {
      const updatedReview = await Review.findByPk(req.params.reviewID, {
        include: [User, Item]
      });
      res.json(updatedReview);
    } else {
      res.status(400).json({ message: 'Review update failed' });
    }
  } catch (error) {
    res.status(400).json({ message: 'Error updating review', error: error.message });
  }
});

// Delete a review
router.delete('/reviews/:reviewID', async (req, res) => {
  try {
    const deleted = await Review.destroy({
      where: { reviewID: req.params.reviewID }
    });
    if (deleted) {
      res.status(204).send();
    } else {
      res.status(404).json({ message: "Review not found" });
    }
  } catch (error) {
    res.status(500).json({ message: "Error deleting review", error: error.message });
  }
});

module.exports = router;
