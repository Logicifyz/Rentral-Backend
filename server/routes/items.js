const express = require('express');
const { Item, Review } = require('../models');
const multer = require('multer');
const router = express.Router();
const { validateToken } = require('../middlewares/auth'); // Middleware to validate token

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// GET all items for a specific user
router.get('/user', validateToken, async (req, res) => {
  try {
    const userID = req.user.userID; // Get the user ID from the token
    console.log('Fetching items for user ID:', userID); // Log the user ID

    const items = await Item.findAll({
      where: { userID: userID }
    });

    console.log('Items fetched from database:', items); // Log the fetched items
    res.json(items);
  } catch (err) {
    console.error('Error fetching items:', err); // Log the detailed error
    res.status(500).json({ message: err.message });
  }
});

router.post('/otheruser', async (req, res) => {
  try {
    const { userID } = req.body; // Get the user ID from the request body
    console.log('Fetching items for user ID:', userID); // Log the user ID

    if (!userID) {
      return res.status(400).json({ message: 'User ID is required' });
    }

    const items = await Item.findAll({
      where: { userID: userID }
    });

    console.log('Items fetched from database:', items); // Log the fetched items
    res.json(items);
  } catch (err) {
    console.error('Error fetching items:', err); // Log the detailed error
    res.status(500).json({ message: err.message });
  }
});

// GET all items
router.get('/all', async (req, res) => {
  console.log('Received request to fetch all items');
  try {
    const items = await Item.findAll();
    console.log('Fetched items:', items);
    res.json(items);
  } catch (err) {
    console.error('Error fetching items:', err);
    res.status(500).json({ message: err.message });
  }
});

// GET a single item by listing_id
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
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST a new item
router.post('/', upload.single('image'), validateToken, async (req, res) => {
  try {
    const { name, description, price, category, community, condition } = req.body;
    const userID = req.user.userID; // Get userID from token
    const image = req.file ? req.file.buffer : null;
    const listed_date = new Date(); // Default to current date
    const newItem = await Item.create({ name, description, price, image, category, community, condition, listed_date, userID });
    res.status(201).json(newItem);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PATCH (update) an item by listing_id
router.patch('/:listing_id', validateToken, upload.single('image'), async (req, res) => {
  try {
    const { name, description, price, category, community, condition } = req.body;
    const image = req.file ? req.file.buffer : null;

    const item = await Item.findByPk(req.params.listing_id);
    if (item) {
      const updatedData = { name, description, price, category, community, condition };
      if (image) {
        updatedData.image = image;
      }
      await item.update(updatedData);
      res.json(item);
    } else {
      res.status(404).json({ message: 'Item not found' });
    }
  } catch (err) {
    console.error('Error updating item:', err); // Log the detailed error
    res.status(400).json({ message: err.message });
  }
});

// DELETE an item by listing_id
router.delete('/:listing_id', validateToken, async (req, res) => {
  try {
    const item = await Item.findByPk(req.params.listing_id);
    if (item) {
      await item.destroy();
      res.json({ message: 'Item deleted' });
    } else {
      res.status(404).json({ message: 'Item not found' });
    }
  } catch (err) {
    console.error('Error deleting item:', err); // Log the detailed error
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
