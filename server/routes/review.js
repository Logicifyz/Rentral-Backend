// routes/reviewRoutes.js
const express = require('express');
const router = express.Router();
const { Review } = require('../models');
const multer = require('multer');

// Multer configuration for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// Middleware to handle Multer errors
const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'File is too large. Max size is 5MB.' });
    }
    return res.status(400).json({ message: err.message });
  } else if (err) {
    return res.status(400).json({ message: err.message });
  }
  next();
};

// Get a single review
router.get('/:id', async (req, res) => {
  try {
    const review = await Review.findByPk(req.params.id);
    if (review) {
      res.json(review);
    } else {
      res.status(404).json({ message: 'Review not found' });
    }
  } catch (error) {
    res.status(500).json({ message: "Error fetching review", error: error.message });
  }
});

// Get all reviews
router.get('/', async (req, res) => {
  try {
    const reviews = await Review.findAll();
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: "Error fetching reviews", error: error.message });
  }
});

// Create a new review with base64 image
router.post('/', upload.single('image'), handleMulterError, async (req, res) => {
  try {
    let imageData = null;
    if (req.file) {
      const base64Image = req.file.buffer.toString('base64');
      imageData = `data:${req.file.mimetype};base64,${base64Image}`;
    }

    const newReview = await Review.create({
      ...req.body,
      image_url: imageData
    });
    res.status(201).json(newReview);
  } catch (error) {
    console.error('Error creating review:', error);
    res.status(400).json({ message: "Error creating review", error: error.message });
  }
});

// Update a review with base64 image
router.put('/:id', upload.single('image'), handleMulterError, async (req, res) => {
  try {
    const updateData = {...req.body};
    if (req.file) {
      const base64Image = req.file.buffer.toString('base64');
      updateData.image_url = `data:${req.file.mimetype};base64,${base64Image}`;
    }

    const [updated] = await Review.update(updateData, {
      where: { id: req.params.id }
    });
    if (updated) {
      const updatedReview = await Review.findByPk(req.params.id);
      res.json(updatedReview);
    } else {
      res.status(404).json({ message: 'Review not found' });
    }
  } catch (error) {
    console.error('Error updating review:', error);
    res.status(400).json({ message: "Error updating review", error: error.message });
  }
});

// Delete a review
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Review.destroy({
      where: { id: req.params.id }
    });
    if (deleted) {
      res.status(204).send("Review deleted");
    } else {
      res.status(404).json({ message: 'Review not found' });
    }
  } catch (error) {
    res.status(500).json({ message: "Error deleting review", error: error.message });
  }
});

module.exports = router;