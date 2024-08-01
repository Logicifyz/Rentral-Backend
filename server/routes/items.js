const express = require('express');
const router = express.Router();
const { Item } = require('../models');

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
    console.log('Fetching all items');
    const items = await Item.findAll();
    console.log('Items fetched:', items);
    res.json(items);
  } catch (error) {
    console.error('Error retrieving items:', error);
    res.status(500).json({ message: 'Error retrieving items', error: error.message });
  }
});

// Get a single item
router.get('/items/:listingID', async (req, res) => {
  try {
    console.log(`Fetching item with ID: ${req.params.listingID}`);
    const item = await Item.findByPk(req.params.listingID);
    if (item) {
      console.log('Item found:', item);
      res.json(item);
    } else {
      console.log('Item not found');
      res.status(404).json({ message: 'Item not found' });
    }
  } catch (error) {
    console.error('Error retrieving item:', error);
    res.status(500).json({ message: 'Error retrieving item', error: error.message });
  }
});

// Create a new item
router.post('/items', validateItem, async (req, res) => {
  console.log('Received item data:', req.body);
  try {
    const newItem = await Item.create({
      ...req.body,
      image: req.body.image // This should be the base64 string
    });
    console.log('New item created:', newItem);
    res.status(201).json(newItem);
  } catch (error) {
    console.error('Error creating item:', error);
    res.status(400).json({ message: 'Error creating item', error: error.message });
  }
});

// Update an item
router.put('/items/:listingID', validateItem, async (req, res) => {
  console.log('Attempting to update item with ID:', req.params.listingID);
  console.log('Update data:', req.body);
  
  try {
    const item = await Item.findByPk(req.params.listingID);

    if (!item) {
      console.log('Item not found in database');
      return res.status(404).json({ message: 'Item not found' });
    }

    const [updated] = await Item.update({
      ...req.body,
      image: req.body.image // This should be the base64 string
    }, {
      where: { listing_id: req.params.listingID }
    });

    if (updated) {
      const updatedItem = await Item.findByPk(req.params.listingID);
      console.log('Item updated successfully:', updatedItem);
      res.json(updatedItem);
    } else {
      console.log('Item found but update operation returned 0');
      res.status(400).json({ message: 'Item found but update failed' });
    }
  } catch (error) {
    console.error('Error updating item:', error);
    res.status(400).json({ message: 'Error updating item', error: error.message });
  }
});

// Delete an item
router.delete('/items/:listingID', async (req, res) => {
  try {
    console.log(`Attempting to delete item with ID: ${req.params.listingID}`);
    const deleted = await Item.destroy({
      where: { listing_id: req.params.listingID }
    });
    if (deleted) {
      console.log('Item deleted successfully');
      res.status(204).send();
    } else {
      console.log('Item not found for deletion');
      res.status(404).json({ message: "Item not found" });
    }
  } catch (error) {
    console.error('Error deleting item:', error);
    res.status(500).json({ message: "Error deleting item", error: error.message });
  }
});

module.exports = router;
