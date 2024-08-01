const express = require('express');
const router = express.Router();
const { Item, Review } = require('../models');

// Middleware for validating the item data (if needed)
const validateItem = (req, res, next) => {
  const { image } = req.body;
  if (image && !/^data:image\/[a-z]+;base64,/.test(image)) {
    return res.status(400).json({ message: 'Invalid image format' });
  }
  next();
};

// Get all items
router.get('/items', async (req, res) => {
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
router.get('/items/:listingID', async (req, res) => {
  try {
    const item = await Item.findByPk(req.params.listingID, {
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
router.post('/items', validateItem, async (req, res) => {
  try {
    const newItem = await Item.create({
      ...req.body,
      image: req.body.image // This should be the base64 string
    });
    res.status(201).json(newItem);
  } catch (error) {
    res.status(400).json({ message: 'Error creating item', error: error.message });
  }
});

// Update an item
router.put('/items/:listingID', validateItem, async (req, res) => {
  try {
    const item = await Item.findByPk(req.params.listingID);

    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    const [updated] = await Item.update({
      ...req.body,
      image: req.body.image // This should be the base64 string
    }, {
      where: { listing_id: req.params.listingID }
    });

    if (updated) {
      const updatedItem = await Item.findByPk(req.params.listingID, {
        include: [Review]
      });
      res.json(updatedItem);
    } else {
      res.status(400).json({ message: 'Item update failed' });
    }
  } catch (error) {
    res.status(400).json({ message: 'Error updating item', error: error.message });
  }
});

// Delete an item
router.delete('/items/:listingID', async (req, res) => {
  try {
    const deleted = await Item.destroy({
      where: { listing_id: req.params.listingID }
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
