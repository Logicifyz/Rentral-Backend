const express = require('express');
const { Item } = require('../models');
const multer = require('multer');
const router = express.Router();

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// GET all items
router.get('/', async (req, res) => {
  try {
    const items = await Item.findAll();
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST a new item
router.post('/', upload.single('image'), async (req, res) => {
  try {
    const { name, description, price, category, community, condition } = req.body;
    const image = req.file ? req.file.buffer : null;
    const listed_date = new Date(); // Default to current date
    const newItem = await Item.create({ name, description, price, image, category, community, condition, listed_date });
    res.status(201).json(newItem);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// GET a single item by listing_id
router.get('/:listing_id', async (req, res) => {
  try {
    const item = await Item.findByPk(req.params.listing_id);
    if (item) {
      res.json(item);
    } else {
      res.status(404).json({ message: 'Item not found' });
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH (update) an item by listing_id
router.patch('/:listing_id', upload.single('image'), async (req, res) => {
  try {
    const { name, description, price, category, community, condition } = req.body;
    const image = req.file ? req.file.buffer : null;
    const item = await Item.findByPk(req.params.listing_id);
    if (item) {
      await item.update({ name, description, price, image, category, community, condition });
      res.json(item);
    } else {
      res.status(404).json({ message: 'Item not found' });
    }
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE an item by listing_id
router.delete('/:listing_id', async (req, res) => {
  try {
    const item = await Item.findByPk(req.params.listing_id);
    if (item) {
      await item.destroy();
      res.json({ message: 'Item deleted' });
    } else {
      res.status(404).json({ message: 'Item not found' });
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
