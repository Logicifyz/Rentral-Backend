const express = require('express');
const router = express.Router();
const { Reviews, Order, User, UserDetails } = require('../models');
const multer = require('multer');
const { validateToken } = require('../middlewares/auth');
const Joi = require('joi');

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ storage: storage, limits: { fileSize: 5 * 1024 * 1024 } }); // 5MB file size limit

// Joi schemas
const reviewSchema = Joi.object({
  orderID: Joi.string().uuid().required(),
  revieweeID: Joi.number().integer().required(),
  rating: Joi.number().min(0).max(5).required(),
  reviewText: Joi.string().max(1000).allow(''),
  itemCondition: Joi.string().valid("Excellent", "Good", "Fair", "Poor").required(),
  communicationWithOwner: Joi.string().valid("Excellent", "Good", "Fair", "Poor").required(),
});

const updateReviewSchema = Joi.object({
  rating: Joi.number().min(0).max(5),
  reviewText: Joi.string().max(1000).allow(''),
  itemCondition: Joi.string().valid("Excellent", "Good", "Fair", "Poor"),
  communicationWithOwner: Joi.string().valid("Excellent", "Good", "Fair", "Poor"),
}).min(1); // At least one field must be present

const reviewerDetailsSchema = Joi.object({
  userID: Joi.number().integer().required(),
});

// GET all reviews for a specific user
router.get('/user', validateToken, async (req, res) => {
  try {
    const userID = req.user.userID;

    const reviews = await Reviews.findAll({
      where: { reviewerID: userID },
      include: [
        { model: Order, as: 'order' },
        { model: User, as: 'reviewee', attributes: ['username'] }
      ]
    });

    res.json({ success: true, data: reviews });
  } catch (err) {
    console.error('Error fetching reviews:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET all reviews
router.get('/all', async (req, res) => {
  console.log('Received request to fetch all reviews');
  try {
    const reviews = await Reviews.findAll({
      include: [
        { model: Order, as: 'order' },
        { model: User, as: 'reviewer', attributes: ['username'] },
        { model: User, as: 'reviewee', attributes: ['username'] }
      ]
    });
    console.log('Fetched reviews:', reviews);
    res.json({ success: true, data: reviews });
  } catch (err) {
    console.error('Error fetching reviews:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST a new review
router.post('/', upload.single('image'), validateToken, async (req, res) => {
  try {
    const { error, value } = reviewSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error.details[0].message });
    }

    const { orderID, revieweeID, rating, reviewText, itemCondition, communicationWithOwner } = value;
    const reviewerID = req.user.userID;
    const image = req.file ? req.file.buffer : null;
    const reviewDate = new Date();

    const newReview = await Reviews.create({
      orderID,
      reviewerID,
      revieweeID,
      rating,
      reviewText,
      itemCondition,
      communicationWithOwner,
      image,
      reviewDate
    });

    res.status(201).json({ success: true, data: newReview });
  } catch (err) {
    console.error('Error creating review:', err);
    res.status(400).json({ success: false, message: err.message });
  }
});

// GET a single review by review_id
router.get('/:reviewID', async (req, res) => {
  try {
    const review = await Reviews.findByPk(req.params.reviewID, {
      include: [
        { model: Order, as: 'order' },
        { model: User, as: 'reviewer', attributes: ['username'] },
        { model: User, as: 'reviewee', attributes: ['username'] }
      ]
    });
    if (review) {
      res.json({ success: true, data: review });
    } else {
      res.status(404).json({ success: false, message: 'Review not found' });
    }
  } catch (err) {
    console.error('Error fetching review:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH (update) a review by review_id
router.patch('/:reviewID', validateToken, upload.single('image'), async (req, res) => {
  try {
    const { error, value } = updateReviewSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error.details[0].message });
    }

    const { rating, reviewText, itemCondition, communicationWithOwner } = value;
    const image = req.file ? req.file.buffer : null;

    const review = await Reviews.findByPk(req.params.reviewID);
    if (review) {
      if (review.reviewerID !== req.user.userID) {
        return res.status(403).json({ success: false, message: 'Not authorized to update this review' });
      }

      const updatedData = { rating, reviewText, itemCondition, communicationWithOwner };
      if (image) {
        updatedData.image = image;
      }
      await review.update(updatedData);
      res.json({ success: true, data: review });
    } else {
      res.status(404).json({ success: false, message: 'Review not found' });
    }
  } catch (err) {
    console.error('Error updating review:', err);
    res.status(400).json({ success: false, message: err.message });
  }
});

// DELETE a review by review_id
router.delete('/:reviewID', validateToken, async (req, res) => {
  try {
    const review = await Reviews.findByPk(req.params.reviewID);
    if (review) {
      if (review.reviewerID !== req.user.userID) {
        return res.status(403).json({ success: false, message: 'Not authorized to delete this review' });
      }
      await review.destroy();
      res.json({ success: true, message: 'Review deleted' });
    } else {
      res.status(404).json({ success: false, message: 'Review not found' });
    }
  } catch (err) {
    console.error('Error deleting review:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get reviewer details
router.post('/reviewerDetails', async (req, res) => {
  try {
    const { error, value } = reviewerDetailsSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error.details[0].message });
    }

    const { userID } = value;

    const userdetails = await UserDetails.findByPk(userID);
    const user = await User.findOne({ where: { userID } });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    let profilePicBase64 = null;
    if (userdetails && userdetails.profilePic) {
      profilePicBase64 = `data:image/png;base64,${userdetails.profilePic.toString('base64')}`;
    }

    res.json({
      success: true,
      data: {
        userID: userdetails.userID,
        username: user.username,
        profilePic: profilePicBase64
      }
    });

  } catch (err) {
    console.error('Error fetching reviewer details:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;