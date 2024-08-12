const bcrypt = require("bcrypt");
const { User, Session, ChatRoom} = require("../models");
const express = require("express");
const router = express.Router();
const Joi = require("joi");
const jwt = require("jsonwebtoken");
const { validateToken } = require("../middlewares/auth");
const { sendVerificationEmail } = require("../middlewares/emailservice");
const { UserDetails } = require("../models");
const { sequelize } = require("../models");
const { where } = require("sequelize");
const LOCKOUT_DURATION = 60000; // 1 minute
const LOCKOUT_THRESHOLD = 3;

const registrationSchema = Joi.object({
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
  password: Joi.string().min(8).required().messages({
    "string.empty": "Password is required.",
    "string.min": "Password must be at least 8 characters long.",
  }),
  birthdate: Joi.date().max("now").iso().required().messages({
    "date.base": "Birthdate must be a valid date.",
    "date.max": "Birthdate cannot be a future date.",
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
  phoneNumber: Joi.string().max(15).required().messages({
    "string.empty": "Phone number is required.",
    "string.max": "Phone number must be at most 15 characters long.",
  }),
  firstName: Joi.string().max(50).required().messages({
    "string.empty": "First name is required.",
    "string.max": "First name must be at most 50 characters long.",
  }),
  lastName: Joi.string().max(50).required().messages({
    "string.empty": "Last name is required.",
    "string.max": "Last name must be at most 50 characters long.",
  }),
  bio: Joi.string().optional().messages({
    "string.base": "Bio must be a string.",
  }),
});
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ where: { email } });

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Check if the account is activated
    if (!user.activation) {
      return res
        .status(403)
        .json({ message: "User account has been deactivated" });
    }

    // Check if the account is locked
    if (user.lockoutUntil && user.lockoutUntil > new Date()) {
      return res
        .status(403)
        .json({ message: "Account is locked. Try again later." });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      user.failedLoginAttempts += 1;

      if (user.failedLoginAttempts >= LOCKOUT_THRESHOLD) {
        user.lockoutUntil = new Date(Date.now() + LOCKOUT_DURATION);
        user.failedLoginAttempts = 0;
      }

      await user.save();
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Reset failed login attempts on successful login
    user.lockoutUntil = null;
    user.failedLoginAttempts = 0;
    await user.save();

    let user_info = {
      userID: user.userID,
      email: user.email,
      username: user.username,
      role: user.role,
      verified: user.verified,
      activation: user.activation,
    };

    const token = jwt.sign(
      {
        userID: user.userID,
        email: user.email,
        username: user.username,
        role: user.role,
        activation: user.activation,
      },
      process.env.JWT_SECRET,
      { expiresIn: "20s" }
    );

    // Create session
    await Session.create({ session_id: token, user_id: user.userID });

    res.status(200).json({
      token: token,
      message: "Login successful",
      user: user_info,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post("/register", async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    // Validate request data against the schema
    const data = await registrationSchema.validateAsync(req.body, {
      abortEarly: false,
    });

    // Destructure the validated data
    const {
      email,
      username,
      password,
      birthdate,
      gender,
      community,
      phoneNumber,
      firstName,
      lastName,
      bio,
    } = data;

    // Check if the email already exists
    let existingUser = await User.findOne({
      where: { email },
      transaction,
    });
    if (existingUser) {
      res.status(400).json({ message: "Email already exists." });
      return;
    }

    // Check if the username already exists
    let existingUsername = await User.findOne({
      where: { username },
      transaction,
    });
    if (existingUsername) {
      res.status(400).json({ message: "Username already exists." });
      return;
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user
    const newUser = await User.create(
      {
        email,
        username,
        password: hashedPassword,
        role: "user",
        verified: false,
        activation: true,
      },
      { transaction }
    );

    // Create associated user details
    await UserDetails.create(
      {
        userID: newUser.userID,
        email,
        birthdate,
        gender,
        community,
        phoneNumber,
        firstName,
        lastName,
        bio,
      },
      { transaction }
    );

    // Commit the transaction
    await transaction.commit();

    const userInfo = {
      userID: newUser.userID,
      email: newUser.email,
      username: newUser.username,
      role: newUser.role,
    };

    // Respond with success message
    res.status(201).json({
      message: `User with email ${newUser.email} registered successfully.`,
      user: { userInfo },
    });
  } catch (error) {
    // Rollback the transaction in case of an error
    await transaction.rollback();

    if (error.isJoi) {
      // Handle validation errors
      const errorMessages = error.details.map((detail) => detail.message);
      res
        .status(400)
        .json({ message: "Validation error", errors: errorMessages });
    } else {
      // Handle other errors
      res.status(500).json({ message: error.message });
    }
  }
});

router.get("/users", async (req, res) => {
  console.log("Fetching users...");
  try {
    const users = await User.findAll({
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
          ],
          // include other fields as needed
        },
      ],
    });

    if (!users) {
      console.log("No users found.");
      return res.status(404).json({ message: "No users found" });
    }

    console.log("Users found:", users.length);

    const combinedUsers = users.map((user) => {
      return {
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
        activation: user.activation,
      };
    });

    res.json(combinedUsers);
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

router.put("/ban", async (req, res) => {
  const { userID } = req.body;
  console.log(`Banning user with ID ${userID}...`);

  if (!userID) {
    return res.status(400).json({ error: "UserID is required" });
  }

  try {
    const user = await User.findOne({ where: { userID } });
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    user.activation = false; // Set banned status
    await user.save();

    res.status(200).json({ message: "User banned successfully" });
  } catch (error) {
    console.error("Error banning user:", error);
    res.status(500).json({ error: "Failed to ban user" });
  }
});

module.exports = router;

  router.delete("/users/:userID", async (req, res) => {
    const { userID } = req.params;
    console.log(`Deleting user with ID ${userID}...`);
    const transaction = await sequelize.transaction();
    try {
        // Set user1_id and user2_id to null in associated chat rooms
        await ChatRoom.update(
            { user1_id: null },
            { where: { user1_id: userID }, transaction }
        );
        await ChatRoom.update(
            { user2_id: null },
            { where: { user2_id: userID }, transaction }
        );

        // Delete the user
        const user = await User.destroy({ where: { userID }, transaction });
        if (user) {
            console.log(`User with ID ${userID} deleted.`);
            await transaction.commit();
            res.status(200).json({ message: "User deleted successfully" });
        } else {
            await transaction.rollback();
            res.status(404).json({ message: "User not found" });
        }
    } catch (error) {
        await transaction.rollback();
        console.error("Error deleting user:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
  });  

router.put("/reactivate", async (req, res) => {
  const { userID } = req.body;

  try {
    const user = await User.findOne({ where: { userID } });

    if (user) {
      console.log("reach here");
      user.activation = true;
      await user.save();
      res.json({ message: "User reactivated" });
    } else {
      res.status(404).json({ message: "User not found" });
    }
  } catch (error) {
    console.error("Error:", error.message);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post('/refreshToken', validateToken, async (req, res) => {
  console.log('Refreshing token...');
  try {
      const userID = req.user.userID; // Extract userID from token payload
      const user = await User.findOne({ where: { userID } });

      if (!user) {
          return res.status(404).json({ message: 'User not found' });
      }

      // Generate a new token
      const newToken = jwt.sign(
          {
              userID: user.userID,
              email: user.email,
              username: user.username,
              role: user.role,
          },
          process.env.JWT_SECRET,
          { expiresIn: '10m' } // Adjust token expiration as needed
      );

      res.json({ success: true, token: newToken });
  } catch (err) {
      console.error('Error refreshing token:', err.message);
      res.status(500).json({ message: 'Server error' });
  }
});

router.get("/auth", validateToken, (req, res) => {
  let userInfo = {
    id: req.user.id,
    email: req.user.email,
    name: req.user.username,
    role: req.user.role,
  };
  res.json({
    user: userInfo,
  });
});

module.exports = router;
