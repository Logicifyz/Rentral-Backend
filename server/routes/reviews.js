const express = require('express');
const router = express.Router();
const { Reviews, Order, User, UserDetails } = require('../models');
const multer = require('multer');
const { validateToken } = require('../middlewares/auth');

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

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

    res.json(reviews);
  } catch (err) {
    console.error('Error fetching reviews:', err);
    res.status(500).json({ message: err.message });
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
    res.json(reviews);
  } catch (err) {
    console.error('Error fetching reviews:', err);
    res.status(500).json({ message: err.message });
  }
});

// POST a new review
router.post('/', upload.single('image'), validateToken, async (req, res) => {
  try {
    const { orderID, revieweeID, rating, reviewText, itemCondition, communicationWithOwner } = req.body;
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

    res.status(201).json(newReview);
  } catch (err) {
    console.error('Error creating review:', err);
    res.status(400).json({ message: err.message });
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
      res.json(review);
    } else {
      res.status(404).json({ message: 'Review not found' });
    }
  } catch (err) {
    console.error('Error fetching review:', err);
    res.status(500).json({ message: err.message });
  }
});

// PATCH (update) a review by review_id
router.patch('/:reviewID', validateToken, upload.single('image'), async (req, res) => {
  try {
    const { rating, reviewText, itemCondition, communicationWithOwner } = req.body;
    const image = req.file ? req.file.buffer : null;

    const review = await Reviews.findByPk(req.params.reviewID);
    if (review) {
      if (review.reviewerID !== req.user.userID) {
        return res.status(403).json({ message: 'Not authorized to update this review' });
      }

      const updatedData = { rating, reviewText, itemCondition, communicationWithOwner };
      if (image) {
        updatedData.image = image;
      }
      await review.update(updatedData);
      res.json(review);
    } else {
      res.status(404).json({ message: 'Review not found' });
    }
  } catch (err) {
    console.error('Error updating review:', err);
    res.status(400).json({ message: err.message });
  }
});

// DELETE a review by review_id
router.delete('/:reviewID', validateToken, async (req, res) => {
  try {
    const review = await Reviews.findByPk(req.params.reviewID);
    if (review) {
      if (review.reviewerID !== req.user.userID) {
        return res.status(403).json({ message: 'Not authorized to delete this review' });
      }
      await review.destroy();
      res.json({ message: 'Review deleted' });
    } else {
      res.status(404).json({ message: 'Review not found' });
    }
  } catch (err) {
    console.error('Error deleting review:', err);
    res.status(500).json({ message: err.message });
  }
});

// Get reviewer details
router.post('/reviewerDetails', async (req, res) => {
  try {
    const { userID } = req.body;

    if (!userID) {
      return res.status(400).json({ message: 'User ID is required' });
    }

    const userdetails = await UserDetails.findByPk(userID);
    const user = await User.findOne({ where: { userID } });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    let profilePicBase64 = null;
    if (userdetails && userdetails.profilePic) {
      profilePicBase64 = `data:image/png;base64,${userdetails.profilePic.toString('base64')}`;
    }

    res.json({
      userID: userdetails.userID,
      username: user.username,
      profilePic: profilePicBase64
    });

  } catch (err) {
    console.error('Error fetching reviewer details:', err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;