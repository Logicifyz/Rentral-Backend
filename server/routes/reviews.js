const express = require('express');
const router = express.Router();
const multer = require('multer');
const { Review } = require('../models');

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Get all reviews
router.get('/reviews', async (req, res) => {
  try {
    const reviews = await Review.findAll();
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving reviews', error: error.message });
  }
});

// Get a single review
router.get('/reviews/:reviewID', async (req, res) => {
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
router.post('/reviews', upload.single('image'), async (req, res) => {
  try {
    const newReview = await Review.create({
      ...req.body,
      image_url: req.file ? req.file.buffer.toString('base64') : undefined
    });
    res.status(201).json(newReview);
  } catch (error) {
    res.status(400).json({ message: 'Error creating review', error: error.message });
  }
});

// Update a review
router.put('/reviews/:reviewID', upload.single('image'), async (req, res) => {
  try {
    const [updated] = await Review.update({
      ...req.body,
      image_url: req.file ? req.file.buffer.toString('base64') : undefined
    }, {
      where: { reviewID: req.params.reviewID }
    });
    if (updated) {
      const updatedReview = await Review.findByPk(req.params.reviewID);
      res.json(updatedReview);
    } else {
      res.status(404).json({ message: "Review not found" });
    }
  } catch (error) {
    res.status(400).json({ message: "Error updating review", error: error.message });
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