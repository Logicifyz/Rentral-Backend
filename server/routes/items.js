const express = require('express');
const router = express.Router();
const multer = require('multer');
const { Item } = require('../models');

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Get all items
router.get('/', async (req, res) => {
  try {
    const items = await Item.findAll();
    res.json(items);
  } catch (error) {
    res.status(500).json({ message: "Error retrieving items", error: error.message });
  }
});

// Get a single item
router.get('/:id', async (req, res) => {
  try {
    const item = await Item.findByPk(req.params.id);
    if (item) {
      res.json(item);
    } else {
      res.status(404).json({ message: "Item not found" });
    }
  } catch (error) {
    res.status(500).json({ message: "Error retrieving item", error: error.message });
  }
});

// Create a new item
router.post('/', upload.single('image'), async (req, res) => {
  try {
    const newItem = await Item.create({
      ...req.body,
      image: req.file ? req.file.buffer : null
    });
    res.status(201).json(newItem);
  } catch (error) {
    res.status(400).json({ message: "Error creating item", error: error.message });
  }
});

// Update an item
router.put('/:id', upload.single('image'), async (req, res) => {
  try {
    const [updated] = await Item.update({
      ...req.body,
      image: req.file ? req.file.buffer : undefined
    }, {
      where: { listing_id: req.params.id }
    });
    if (updated) {
      const updatedItem = await Item.findByPk(req.params.id);
      res.json(updatedItem);
    } else {
      res.status(404).json({ message: "Item not found" });
    }
  } catch (error) {
    res.status(400).json({ message: "Error updating item", error: error.message });
  }
});

// Delete an item
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Item.destroy({
      where: { listing_id: req.params.id }
    });
    if (deleted) {
      res.status(204).send();
    } else {
      res.status(404).json({ message: "Item not found" });
    }
  } catch (error) {
    res.status(500).json({ message: "Error deleting item", error: error.message });
  }
});

module.exports = router;