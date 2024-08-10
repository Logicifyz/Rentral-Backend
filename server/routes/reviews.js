const express = require('express');
const router = express.Router();
const { Reviews, Order, User } = require('../models');
const multer = require('multer');
const upload = multer();

// Create a new review
router.post('/create-review', upload.single('image'), async (req, res) => {
  try {
    const { orderID, reviewerID, revieweeID, rating, reviewText, itemCondition, communicationWithOwner } = req.body;
    const image = req.file ? req.file.buffer : null;

    const newReview = await Reviews.create({
      orderID,
      reviewerID,
      revieweeID,
      rating,
      reviewText,
      itemCondition,
      communicationWithOwner,
      image
    });

    res.status(201).json(newReview);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all reviews
router.get('/all-reviews', async (req, res) => {
  try {
    const reviews = await Reviews.findAll({
      include: [
        { model: Order, as: 'order' },
        { model: User, as: 'reviewer', attributes: ['username'] },
        { model: User, as: 'reviewee', attributes: ['username'] }
      ]
    });
    res.status(200).json(reviews);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get review by ID
router.get('/review/:id', async (req, res) => {
  try {
    const review = await Reviews.findByPk(req.params.id, {
      include: [
        { model: Order, as: 'order' },
        { model: User, as: 'reviewer', attributes: ['username'] },
        { model: User, as: 'reviewee', attributes: ['username'] }
      ]
    });
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }
    res.status(200).json(review);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update a review
router.put('/update-review/:id', upload.single('image'), async (req, res) => {
  try {
    const { rating, reviewText, itemCondition, communicationWithOwner } = req.body;
    const image = req.file ? req.file.buffer : undefined;

    const review = await Reviews.findByPk(req.params.id);
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }

    const updatedReview = await review.update({
      rating,
      reviewText,
      itemCondition,
      communicationWithOwner,
      ...(image && { image })
    });

    res.status(200).json(updatedReview);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete a review
router.delete('/delete-review/:id', async (req, res) => {
  try {
    const review = await Reviews.findByPk(req.params.id);
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }
    await review.destroy();
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;