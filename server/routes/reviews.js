const express = require("express");
const router = express.Router();
const { Reviews } = require("../models");
const Joi = require("joi");
const multer = require('multer');
const upload = multer();

const reviewSchema = Joi.object({
  orderID: Joi.number().integer().positive().required().messages({
    "number.base": "Order/Rental ID must be a number.",
    "number.integer": "Order/Rental ID must be an integer.",
    "number.positive": "Order/Rental ID must be a positive number.",
    "any.required": "Order/Rental ID is required.",
  }),
  rating: Joi.number().min(1).max(5).precision(1).required().messages({
    "number.base": "Rating must be a number.",
    "number.min": "Rating must be at least 1.",
    "number.max": "Rating must be at most 5.",
    "number.precision": "Rating must have at most one decimal place.",
    "any.required": "Rating is required.",
  }),
  reviewText: Joi.string().optional().allow("").messages({
    "string.base": "Review text must be a string.",
  }),
  itemCondition: Joi.string()
    .valid("Excellent", "Good", "Fair", "Poor")
    .required()
    .messages({
      "any.only": "Item condition must be one of [Excellent, Good, Fair, Poor].",
      "any.required": "Item condition is required.",
    }),
  communicationWithOwner: Joi.string()
    .valid("Excellent", "Good", "Fair", "Poor")
    .required()
    .messages({
      "any.only": "Communication with owner must be one of [Excellent, Good, Fair, Poor].",
      "any.required": "Communication with owner is required.",
    }),
  reviewDate: Joi.date().default(Date.now).optional().messages({
    "date.base": "Review date must be a valid date.",
  }),
  image: Joi.binary().optional(),
});

router.post("/create-review", upload.single('image'), async (req, res) => {
  console.log('Request to /create-review received');
  try {
    const reviewData = {
      ...req.body,
      image: req.file ? req.file.buffer : null,
    };

    const { error, value } = reviewSchema.validate(reviewData, {
      abortEarly: false,
    });

    if (error) {
      return res
        .status(400)
        .json({ errors: error.details.map((e) => e.message) });
    }

    const newReview = await Reviews.create(value);
    res.status(201).json(newReview);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/all-reviews", async (req, res) => {
  try {
    const reviews = await Reviews.findAll({
      attributes: { exclude: ['image'] }
    });
    res.status(200).json(reviews);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/review/:id", async (req, res) => {
  try {
    const review = await Reviews.findByPk(req.params.id);
    if (!review) {
      return res.status(404).json({ error: "Review not found" });
    }
    res.status(200).json(review);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/update-review/:id", upload.single('image'), async (req, res) => {
  try {
    const reviewData = {
      ...req.body,
      image: req.file ? req.file.buffer : undefined,
    };

    const { error, value } = reviewSchema.validate(reviewData, {
      abortEarly: false,
    });

    if (error) {
      return res
        .status(400)
        .json({ errors: error.details.map((e) => e.message) });
    }

    const review = await Reviews.findByPk(req.params.id);
    if (!review) {
      return res.status(404).json({ error: "Review not found" });
    }

    const updatedReview = await review.update(value);
    res.status(200).json(updatedReview);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete("/delete-review/:id", async (req, res) => {
  try {
    const review = await Reviews.findByPk(req.params.id);
    if (!review) {
      return res.status(404).json({ error: "Review not found" });
    }
    await review.destroy();
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;