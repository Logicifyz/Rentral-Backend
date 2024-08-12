const express = require('express');
const router = express.Router();
const { Reviews, Order, User, UserDetails, Item } = require('../models');
const multer = require('multer');
const { validateToken } = require('../middlewares/auth');
const Joi = require('joi');

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ storage: storage, limits: { fileSize: 5 * 1024 * 1024 } }); // 5MB file size limit

// Joi schemas
const reviewSchema = Joi.object({
  orderID: Joi.string().uuid().required(),
  title: Joi.string().max(100).required(),
  rating: Joi.number().min(0).max(5).required(),
  reviewText: Joi.string().max(1000).allow(''),
  itemCondition: Joi.string().valid("Excellent", "Good", "Fair", "Poor").required(),
  communicationWithOwner: Joi.string().valid("Excellent", "Good", "Fair", "Poor").required(),
});

const updateReviewSchema = Joi.object({
  title: Joi.string().max(100),
  rating: Joi.number().min(0).max(5),
  reviewText: Joi.string().max(1000).allow(''),
  itemCondition: Joi.string().valid("Excellent", "Good", "Fair", "Poor"),
  communicationWithOwner: Joi.string().valid("Excellent", "Good", "Fair", "Poor"),
}).min(1);

const reviewerDetailsSchema = Joi.object({
  userID: Joi.number().integer().required(),
});

// Helper function to convert Buffer to base64
const bufferToBase64 = (buffer) => {
  if (buffer) {
    return `data:image/jpeg;base64,${buffer.toString('base64')}`;
  }
  return null;
};

// GET all reviews
router.get('/all', async (req, res) => {
  try {
    const reviews = await Reviews.findAll({
      include: [
        {
          model: Order,
          as: 'order',
          include: [
            { 
              model: User, 
              as: 'renter', 
              attributes: ['userID', 'username'],
              include: [
                { 
                  model: UserDetails, 
                  as: 'details', // Corrected: Using the 'details' alias
                  attributes: ['profilePic'] 
                }
              ]
            },
            { model: User, as: 'rentee', attributes: ['userID', 'username'] },
            { model: Item, as: 'Item', attributes: ['name'] }
          ]
        }
      ]
    });

    const reviewsWithDetails = reviews.map(review => ({
      ...review.toJSON(),
      image: bufferToBase64(review.image),
      reviewerUsername: review.order.renter.username,
      revieweeUsername: review.order.rentee.username,
      itemName: review.order.Item.name,
      reviewerProfilePic: bufferToBase64(review.order.renter.details?.profilePic)
    }));

    res.json({ success: true, data: reviewsWithDetails });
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

    const { orderID, title, rating, reviewText, itemCondition, communicationWithOwner } = value;
    const image = req.file ? req.file.buffer : null;
    const reviewDate = new Date();

    const order = await Order.findByPk(orderID, {
      include: [
        { 
          model: User, 
          as: 'renter', 
          attributes: ['userID', 'username'],
          include: [{ model: UserDetails, as: 'details', attributes: ['profilePic'] }] // Corrected
        },
        { model: User, as: 'rentee', attributes: ['userID', 'username'] },
        { model: Item, as: 'Item', attributes: ['name'] }
      ]
    });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (order.renterId !== req.user.userID) {
      return res.status(403).json({ success: false, message: 'Not authorized to create this review' });
    }

    const newReview = await Reviews.create({
      orderID,
      title,
      rating,
      reviewText,
      itemCondition,
      communicationWithOwner,
      image,
      reviewDate
    });

    const reviewWithDetails = {
      ...newReview.toJSON(),
      image: bufferToBase64(newReview.image),
      reviewerUsername: order.renter.username,
      revieweeUsername: order.rentee.username,
      itemName: order.Item.name,
      reviewerProfilePic: bufferToBase64(order.renter.details?.profilePic)
    };

    res.status(201).json({ success: true, data: reviewWithDetails });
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
        {
          model: Order,
          as: 'order',
          include: [
            { 
              model: User, 
              as: 'renter', 
              attributes: ['userID', 'username'],
              include: [{ model: UserDetails, as: 'details', attributes: ['profilePic'] }] // Corrected
            },
            { model: User, as: 'rentee', attributes: ['userID', 'username'] },
            { model: Item, as: 'Item', attributes: ['name'] }
          ]
        }
      ]
    });

    if (review) {
      const reviewWithDetails = {
        ...review.toJSON(),
        image: bufferToBase64(review.image),
        reviewerUsername: review.order.renter.username,
        revieweeUsername: review.order.rentee.username,
        itemName: review.order.Item.name,
        reviewerProfilePic: bufferToBase64(review.order.renter.details?.profilePic)
      };
      res.json({ success: true, data: reviewWithDetails });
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

    const { title, rating, reviewText, itemCondition, communicationWithOwner } = value;
    const image = req.file ? req.file.buffer : undefined;

    const review = await Reviews.findByPk(req.params.reviewID, {
      include: [
        {
          model: Order,
          as: 'order',
          include: [
            { 
              model: User, 
              as: 'renter', 
              attributes: ['userID', 'username'],
              include: [{ model: UserDetails, as: 'details', attributes: ['profilePic'] }] // Corrected
            },
            { model: User, as: 'rentee', attributes: ['userID', 'username'] },
            { model: Item, as: 'Item', attributes: ['name'] }
          ]
        }
      ]
    });

    if (review) {
      if (review.order.renterId !== req.user.userID) {
        return res.status(403).json({ success: false, message: 'Not authorized to update this review' });
      }

      const updatedData = { title, rating, reviewText, itemCondition, communicationWithOwner };
      if (image !== undefined) {
        updatedData.image = image;
      }
      await review.update(updatedData);

      const updatedReview = await Reviews.findByPk(req.params.reviewID, {
        include: [
          {
            model: Order,
            as: 'order',
            include: [
              { 
                model: User, 
                as: 'renter', 
                attributes: ['userID', 'username'],
                include: [{ model: UserDetails, as: 'details', attributes: ['profilePic'] }] // Corrected
              },
              { model: User, as: 'rentee', attributes: ['userID', 'username'] },
              { model: Item, as: 'Item', attributes: ['name'] }
            ]
          }
        ]
      });

      const reviewWithDetails = {
        ...updatedReview.toJSON(),
        image: bufferToBase64(updatedReview.image),
        reviewerUsername: updatedReview.order.renter.username,
        revieweeUsername: updatedReview.order.rentee.username,
        itemName: updatedReview.order.Item.name,
        reviewerProfilePic: bufferToBase64(updatedReview.order.renter.details?.profilePic)
      };

      res.json({ success: true, data: reviewWithDetails });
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
    const review = await Reviews.findByPk(req.params.reviewID, {
      include: [{ model: Order, as: 'order' }]
    });
    if (review) {
      if (review.order.renterId !== req.user.userID) {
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