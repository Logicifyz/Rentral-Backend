const express = require("express");
const router = express.Router();
const Joi = require("joi");
const { UserDetails } = require("../models");
const { validateToken } = require("../middlewares/auth");
const { sequelize } = require("../models");
const { User } = require("../models");
const { userDetails } = require("../models");
const jwt = require("jsonwebtoken");
const { Op } = require("sequelize");

// Define schema for updating profile
const updateProfileSchema = Joi.object({
  userID: Joi.number().messages({
    "number.base": "User ID must be a number.",
    "any.required": "User ID is required.",
  }),
  email: Joi.string().email().required().messages({
    "string.empty": "Email is required.",
    "string.email": "Email must be a valid email address.",
  }),
  username: Joi.string().alphanum().min(3).max(30).required().messages({
    "string.empty": "Username is required.",
    "string.alphanum": "Username must only contain alpha-numeric characters.",
    "string.min": "Username must be at least 3 characters long.",
    "string.max": "Username must be at most 30 characters long.",
  }),
  birthdate: Joi.date().required().messages({
    "date.base": "Birthdate must be a valid date.",
    "any.required": "Birthdate is required.",
  }),
  gender: Joi.string().valid("male", "female", "other").required().messages({
    "any.only": "Gender must be one of [male, female, other].",
    "any.required": "Gender is required.",
  }),
  community: Joi.string().max(50).required().messages({
    "string.empty": "Community is required.",
    "string.max": "Community must be at most 50 characters long.",
  }),
  phoneNumber: Joi.string().max(15).required().min(8).messages({
    "string.empty": "Phone number is required.",
    "string.max": "Phone number must be at most 15 characters long.",
    "string.min": "Phone number must be at least 8 characters long.",
  }),
  firstName: Joi.string().max(50).required().messages({
    "string.empty": "First name is required.",
    "string.max": "First name must be at most 50 characters long.",
  }),
  lastName: Joi.string().max(50).required().messages({
    "string.empty": "Last name is required.",
    "string.max": "Last name must be at most 50 characters long.",
  }),
  bio: Joi.string().allow("", null).optional().messages({
    "string.base": "Bio must be a string.",
  }),
});

router.post("/otherprofile", async (req, res) => {
    const { userID } = req.body;
    console.log("Fetching user profile for userID:", userID);
  
    if (!userID) {
      return res.status(400).json({ message: "userID is required" });
    }
  
    try {
      const user = await User.findOne({
        where: { userID },
        include: [
          {
            model: UserDetails,
            as: "details",
            attributes: [
              "community",
              "phoneNumber",
              "firstName",
              "lastName",
              "birthdate",
              "gender",
              "profilePic",
                "bio",
            ],
          },
        ],
      });
  
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
  
      // Convert profilePic to base64 if it exists, otherwise set to null
      const profilePicBase64 = user.details.profilePic
        ? user.details.profilePic.toString('base64')
        : null;
  
      const userInfo = {
        userID: user.userID,
        username: user.username,
        email: user.email,
        role: user.role,
        birthdate: user.details?.birthdate || null,
        gender: user.details?.gender || null,
        community: user.details?.community || null,
        phoneNumber: user.details?.phoneNumber || null,
        firstName: user.details?.firstName || null,
        lastName: user.details?.lastName || null,
        profilePic: profilePicBase64,
        activation: user.activation,
        bio: user.details?.bio || null,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      };
  
      res.json(userInfo);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

router.get("/profile", validateToken, async (req, res) => {
  try {
    console.log("Fetching user profile for userID:", req.user.userID);
    const userDetails = await UserDetails.findOne({
      where: { userID: req.user.userID },
    });
    const user = await User.findOne({
      where: { userID: req.user.userID },
    });
    if (!userDetails) {
      return res.status(404).json({ message: "User profile not found" });
    }



    res.status(200).json({
      user: {
        userID: UserDetails.userID,
        email: UserDetails.email,
        username: user.username,
        ...userDetails.dataValues,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put("/profile", validateToken, async (req, res) => {
  try {
    // Validate request body
    const data = await updateProfileSchema.validateAsync(req.body, {
      abortEarly: false,
    });

    // Fetch the current user
    const user = await User.findOne({
      where: { userID: req.user.userID },
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check if the new username or email already exists
    if (data.username !== user.username) {
      const existingUsername = await User.findOne({
        where: { username: data.username },
      });
      if (existingUsername) {
        return res.status(400).json({ message: "Username already exists" });
      }
    }

    if (data.email !== user.email) {
      const existingEmail = await User.findOne({
        where: { email: data.email },
      });
      if (existingEmail) {
        return res.status(400).json({ message: "Email already exists" });
      }
    }

    // Update user details
    await UserDetails.update(data, {
      where: { userID: req.user.userID },
    });
    await User.update(
      { email: data.email, username: data.username },
      {
        where: { userID: req.user.userID },
      }
    );

    // Prepare the updated user info
    const updatedUser = await User.findOne({
      where: { userID: req.user.userID },
    });

    const user_info = {
      userID: updatedUser.userID,
      email: updatedUser.email,
      username: updatedUser.username,
      role: updatedUser.role,
      verified: updatedUser.verified,
    };

    // Generate a new JWT token
    const newToken = jwt.sign(
      {
        userID: updatedUser.userID,
        email: updatedUser.email,
        username: updatedUser.username,
        role: updatedUser.role,
        activation: updatedUser.activation,
      },
      process.env.JWT_SECRET,
      { expiresIn: "20s" }
    );

    res.status(200).json({
      newtoken: newToken,
      message: "Update successful",
      user: user_info,
    });
  } catch (error) {
    if (error.isJoi) {
      // Handle validation errors
      const errorMessages = error.details.map((detail) => detail.message);
      res
        .status(400)
        .json({ message: "Validation error", errors: errorMessages });
    } else {
      res.status(500).json({ message: error.message });
    }
  }
});

router.post("/profilepic", validateToken, async (req, res) => {
  const { userID } = req.body;  
  
  const user = await UserDetails.findOne({
    where: { userID },
  });
  const profilepic = user.profilePic? user.profilePic.toString('base64') : null;
  res.json({ profilePic: profilepic });
});

router.delete("/profile", validateToken, async (req, res) => {
  const transaction = await sequelize.transaction(); // Start a transaction

  try {
    // Delete user details associated with the user
    const user = await User.findOne({
      where: { email: req.user.email },
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    await User.destroy({
      where: { email: req.user.email },
      transaction,
    });

    await transaction.commit(); // Commit the transaction

    res.status(200).json({ message: "Account deleted successfully" });
  } catch (error) {
    await transaction.rollback(); // Rollback the transaction on error
    res.status(500).json({ message: error.message });
  }
});
router.post("/check-existence", async (req, res) => {
  const { field, value, userID } = req.body;

  try {
    // Check if the field exists in the User table, excluding the current user
    const user = await User.findOne({
      where: {
        [field]: value,
        userID: { [Op.ne]: userID }, // Exclude current user
      },
    });

    const exists = !!user; // true if user is found, otherwise false
    res.status(200).json({ exists });
  } catch (error) {
    console.error("Error checking existence:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

module.exports = router;
