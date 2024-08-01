const express = require('express');
const router = express.Router();
const { User, Review } = require('../models');

// Get all users
router.get('/', async (req, res) => {
  try {
    const users = await User.findAll({
      include: [Review]
    });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: "Error retrieving users", error: error.message });
  }
});

// Get a single user
router.get('/:userID', async (req, res) => {
  try {
    const user = await User.findByPk(req.params.userID, {
      include: [Review]
    });
    if (user) {
      res.json(user);
    } else {
      res.status(404).json({ message: "User not found" });
    }
  } catch (error) {
    res.status(500).json({ message: "Error retrieving user", error: error.message });
  }
});

// Create a new user
router.post('/', async (req, res) => {
  try {
    const newUser = await User.create(req.body);
    res.status(201).json(newUser);
  } catch (error) {
    res.status(400).json({ message: "Error creating user", error: error.message });
  }
});

// Update a user
router.put('/:userID', async (req, res) => {
  try {
    const [updated] = await User.update(req.body, {
      where: { userID: req.params.userID }
    });
    if (updated) {
      const updatedUser = await User.findByPk(req.params.userID, {
        include: [Review]
      });
      res.json(updatedUser);
    } else {
      res.status(404).json({ message: "User not found" });
    }
  } catch (error) {
    res.status(400).json({ message: "Error updating user", error: error.message });
  }
});

// Delete a user
router.delete('/:userID', async (req, res) => {
  try {
    const deleted = await User.destroy({
      where: { userID: req.params.userID }
    });
    if (deleted) {
      res.status(204).send();
    } else {
      res.status(404).json({ message: "User not found" });
    }
  } catch (error) {
    res.status(500).json({ message: "Error deleting user", error: error.message });
  }
});

module.exports = router;
