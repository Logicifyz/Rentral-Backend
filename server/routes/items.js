const express = require('express');
const router = express.Router();
const { Item, Review } = require('../models');

// Get all items
router.get('/', async (req, res) => {
  try {
    const items = await Item.findAll({
      include: [Review]
    });
    res.json(items);
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving items', error: error.message });
  }
});

// Get a single item
router.get('/:listing_id', async (req, res) => {
  try {
    const item = await Item.findByPk(req.params.listing_id, {
      include: [Review]
    });
    if (item) {
      res.json(item);
    } else {
      res.status(404).json({ message: 'Item not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving item', error: error.message });
  }
});

// Create a new item
router.post('/', async (req, res) => {
  try {
    const newItem = await Item.create(req.body);
    res.status(201).json(newItem);
  } catch (error) {
    res.status(400).json({ message: 'Error creating item', error: error.message });
  }
});

// Update an item
router.put('/:listing_id', async (req, res) => {
  try {
    const [updated] = await Item.update(req.body, {
      where: { listing_id: req.params.listing_id }
    });
    if (updated) {
      const updatedItem = await Item.findByPk(req.params.listing_id);
      res.json(updatedItem);
    } else {
      res.status(404).json({ message: 'Item not found' });
    }
  } catch (error) {
    res.status(400).json({ message: 'Error updating item', error: error.message });
  }
});

// Delete an item
router.delete('/:listing_id', async (req, res) => {
  try {
    const deleted = await Item.destroy({
      where: { listing_id: req.params.listing_id }
    });
    if (deleted) {
      res.status(204).send();
    } else {
      res.status(404).json({ message: 'Item not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Error deleting item', error: error.message });
  }
});

module.exports = router;