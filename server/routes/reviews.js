const express = require('express');
const router = express.Router();
const { Reviews, Order, User, UserDetails, Item } = require('../models');
const multer = require('multer');
const { validateToken } = require('../middlewares/auth');
const Joi = require('joi');
const { Op } = require('sequelize');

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

// Helper function to convert Buffer to base64
const bufferToBase64 = (buffer) => {
  if (buffer) {
    return `data:image/jpeg;base64,${buffer.toString('base64')}`;
  }
  return null;
};

// GET all reviews with filtering options
router.get('/all', async (req, res) => {
  try {
    const { filter, order = 'DESC' } = req.query;
    let whereClause = {};
    let orderClause = [['reviewDate', order]];

    if (filter === 'fromRenter') {
      whereClause = { isFromRenter: true };
    } else if (filter === 'fromRentee') {
      whereClause = { isFromRenter: false };
    }

    const reviews = await Reviews.findAll({
      where: whereClause,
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
                  as: 'details',
                  attributes: ['profilePic'] 
                }
              ]
            },
            { 
              model: User, 
              as: 'rentee', 
              attributes: ['userID', 'username'],
              include: [
                { 
                  model: UserDetails, 
                  as: 'details',
                  attributes: ['profilePic'] 
                }
              ]
            },
            { model: Item, as: 'Item', attributes: ['name'] }
          ]
        }
      ],
      order: orderClause
    });

    const reviewsWithDetails = reviews.map(review => ({
      ...review.toJSON(),
      image: bufferToBase64(review.image),
      reviewerUsername: review.isFromRenter ? review.order.renter.username : review.order.rentee.username,
      revieweeUsername: review.isFromRenter ? review.order.rentee.username : review.order.renter.username,
      reviewerProfilePic: bufferToBase64(review.isFromRenter ? review.order.renter.details?.profilePic : review.order.rentee.details?.profilePic),
      revieweeProfilePic: bufferToBase64(review.isFromRenter ? review.order.rentee.details?.profilePic : review.order.renter.details?.profilePic),
      itemName: review.order.Item.name,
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
          include: [{ model: UserDetails, as: 'details', attributes: ['profilePic'] }]
        },
        { 
          model: User, 
          as: 'rentee', 
          attributes: ['userID', 'username'],
          include: [{ model: UserDetails, as: 'details', attributes: ['profilePic'] }]
        },
        { model: Item, as: 'item', attributes: ['name'] } // Use correct alias 'item'
      ]
    });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const isFromRenter = order.renterId === req.user.userID;
    const isFromRentee = order.renteeId === req.user.userID;

    if (!isFromRenter && !isFromRentee) {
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
      reviewDate,
      isFromRenter
    });

    const reviewWithDetails = {
      ...newReview.toJSON(),
      image: bufferToBase64(newReview.image),
      reviewerUsername: isFromRenter ? order.renter.username : order.rentee.username,
      revieweeUsername: isFromRenter ? order.rentee.username : order.renter.username,
      reviewerProfilePic: bufferToBase64(isFromRenter ? order.renter.details?.profilePic : order.rentee.details?.profilePic),
      revieweeProfilePic: bufferToBase64(isFromRenter ? order.rentee.details?.profilePic : order.renter.details?.profilePic),
      itemName: order.item.name, // Access item name correctly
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
              include: [{ model: UserDetails, as: 'details', attributes: ['profilePic'] }]
            },
            { 
              model: User, 
              as: 'rentee', 
              attributes: ['userID', 'username'],
              include: [{ model: UserDetails, as: 'details', attributes: ['profilePic'] }]
            },
            { model: Item, as: 'Item', attributes: ['name'] }
          ]
        }
      ]
    });

    if (review) {
      const reviewWithDetails = {
        ...review.toJSON(),
        image: bufferToBase64(review.image),
        reviewerUsername: review.isFromRenter ? review.order.renter.username : review.order.rentee.username,
        revieweeUsername: review.isFromRenter ? review.order.rentee.username : review.order.renter.username,
        reviewerProfilePic: bufferToBase64(review.isFromRenter ? review.order.renter.details?.profilePic : review.order.rentee.details?.profilePic),
        revieweeProfilePic: bufferToBase64(review.isFromRenter ? review.order.rentee.details?.profilePic : review.order.renter.details?.profilePic),
        itemName: review.order.Item.name,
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
              include: [{ model: UserDetails, as: 'details', attributes: ['profilePic'] }]
            },
            { 
              model: User, 
              as: 'rentee', 
              attributes: ['userID', 'username'],
              include: [{ model: UserDetails, as: 'details', attributes: ['profilePic'] }]
            },
            { model: Item, as: 'Item', attributes: ['name'] }
          ]
        }
      ]
    });

    if (review) {
      if ((review.isFromRenter && review.order.renterId !== req.user.userID) || 
          (!review.isFromRenter && review.order.renteeId !== req.user.userID)) {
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
                include: [{ model: UserDetails, as: 'details', attributes: ['profilePic'] }]
              },
              { 
                model: User, 
                as: 'rentee', 
                attributes: ['userID', 'username'],
                include: [{ model: UserDetails, as: 'details', attributes: ['profilePic'] }]
              },
              { model: Item, as: 'Item', attributes: ['name'] }
            ]
          }
        ]
      });

      const reviewWithDetails = {
        ...updatedReview.toJSON(),
        image: bufferToBase64(updatedReview.image),
        reviewerUsername: updatedReview.isFromRenter ? updatedReview.order.renter.username : updatedReview.order.rentee.username,
        revieweeUsername: updatedReview.isFromRenter ? updatedReview.order.rentee.username : updatedReview.order.renter.username,
        reviewerProfilePic: bufferToBase64(updatedReview.isFromRenter ? updatedReview.order.renter.details?.profilePic : updatedReview.order.rentee.details?.profilePic),
        revieweeProfilePic: bufferToBase64(updatedReview.isFromRenter ? updatedReview.order.rentee.details?.profilePic : updatedReview.order.renter.details?.profilePic),
        itemName: updatedReview.order.Item.name,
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
      if ((review.isFromRenter && review.order.renterId !== req.user.userID) || 
          (!review.isFromRenter && review.order.renteeId !== req.user.userID)) {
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

// GET reviews for a specific order
router.get('/order/:orderID', async (req, res) => {
  try {
    const reviews = await Reviews.findAll({
      where: { orderID: req.params.orderID },
      include: [
        {
          model: Order,
          as: 'order',
          include: [
            { 
              model: User, 
              as: 'renter', 
              attributes: ['userID', 'username'],
              include: [{ model: UserDetails, as: 'details', attributes: ['profilePic'] }]
            },
            { 
              model: User, 
              as: 'rentee', 
              attributes: ['userID', 'username'],
              include: [{ model: UserDetails, as: 'details', attributes: ['profilePic'] }]
            },
            { model: Item, as: 'Item', attributes: ['name'] }
          ]
        }
      ]
    });

    const reviewsWithDetails = reviews.map(review => ({
      ...review.toJSON(),
      image: bufferToBase64(review.image),
      reviewerUsername: review.isFromRenter ? review.order.renter.username : review.order.rentee.username,
      revieweeUsername: review.isFromRenter ? review.order.rentee.username : review.order.renter.username,
      reviewerProfilePic: bufferToBase64(review.isFromRenter ? review.order.renter.details?.profilePic : review.order.rentee.details?.profilePic),
      revieweeProfilePic: bufferToBase64(review.isFromRenter ? review.order.rentee.details?.profilePic : review.order.renter.details?.profilePic),
      itemName: review.order.Item.name,
    }));

    res.json({ success: true, data: reviewsWithDetails });
  } catch (err) {
    console.error('Error fetching reviews for order:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET reviews by a specific user (as reviewer)
router.get('/user/:userID/given', async (req, res) => {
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
              include: [{ model: UserDetails, as: 'details', attributes: ['profilePic'] }]
            },
            { 
              model: User, 
              as: 'rentee', 
              attributes: ['userID', 'username'],
              include: [{ model: UserDetails, as: 'details', attributes: ['profilePic'] }]
            },
            { model: Item, as: 'Item', attributes: ['name'] }
          ],
          where: {
            [Op.or]: [
              { renterId: req.params.userID, '$Reviews.isFromRenter$': true },
              { renteeId: req.params.userID, '$Reviews.isFromRenter$': false }
            ]
          }
        }
      ]
    });

    const reviewsWithDetails = reviews.map(review => ({
      ...review.toJSON(),
      image: bufferToBase64(review.image),
      reviewerUsername: review.isFromRenter ? review.order.renter.username : review.order.rentee.username,
      revieweeUsername: review.isFromRenter ? review.order.rentee.username : review.order.renter.username,
      reviewerProfilePic: bufferToBase64(review.isFromRenter ? review.order.renter.details?.profilePic : review.order.rentee.details?.profilePic),
      revieweeProfilePic: bufferToBase64(review.isFromRenter ? review.order.rentee.details?.profilePic : review.order.renter.details?.profilePic),
      itemName: review.order.Item.name,
    }));

    res.json({ success: true, data: reviewsWithDetails });
  } catch (err) {
    console.error('Error fetching reviews given by user:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET reviews for a specific user (as reviewee)
router.get('/user/:userID/received', async (req, res) => {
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
              include: [{ model: UserDetails, as: 'details', attributes: ['profilePic'] }]
            },
            { 
              model: User, 
              as: 'rentee', 
              attributes: ['userID', 'username'],
              include: [{ model: UserDetails, as: 'details', attributes: ['profilePic'] }]
            },
            { model: Item, as: 'Item', attributes: ['name'] }
          ],
          where: {
            [Op.or]: [
              { renterId: req.params.userID, '$Reviews.isFromRenter$': false },
              { renteeId: req.params.userID, '$Reviews.isFromRenter$': true }
            ]
          }
        }
      ]
    });

    const reviewsWithDetails = reviews.map(review => ({
      ...review.toJSON(),
      image: bufferToBase64(review.image),
      reviewerUsername: review.isFromRenter ? review.order.renter.username : review.order.rentee.username,
      revieweeUsername: review.isFromRenter ? review.order.rentee.username : review.order.renter.username,
      reviewerProfilePic: bufferToBase64(review.isFromRenter ? review.order.renter.details?.profilePic : review.order.rentee.details?.profilePic),
      revieweeProfilePic: bufferToBase64(review.isFromRenter ? review.order.rentee.details?.profilePic : review.order.renter.details?.profilePic),
      itemName: review.order.Item.name,
    }));

    res.json({ success: true, data: reviewsWithDetails });
  } catch (err) {
    console.error('Error fetching reviews received by user:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET average rating for a user
router.get('/user/:userID/average-rating', async (req, res) => {
  try {
    const result = await Reviews.findOne({
      attributes: [
        [sequelize.fn('AVG', sequelize.col('rating')), 'averageRating'],
        [sequelize.fn('COUNT', sequelize.col('reviewID')), 'totalReviews']
      ],
      include: [
        {
          model: Order,
          as: 'order',
          attributes: [],
          where: {
            [Op.or]: [
              { renterId: req.params.userID, '$Reviews.isFromRenter$': false },
              { renteeId: req.params.userID, '$Reviews.isFromRenter$': true }
            ]
          }
        }
      ],
      raw: true
    });

    if (result) {
      res.json({ 
        success: true, 
        data: {
          averageRating: parseFloat(result.averageRating).toFixed(1),
          totalReviews: result.totalReviews
        }
      });
    } else {
      res.json({ success: true, data: { averageRating: 0, totalReviews: 0 } });
    }
  } catch (err) {
    console.error('Error calculating average rating:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;