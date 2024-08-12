const express = require('express');
const { Item } = require('../models');
const multer = require('multer');
const router = express.Router();
const { validateToken } = require('../middlewares/auth'); // Middleware to validate token
const { UserDetails } = require('../models'); // Import the UserDetails model
const { User } = require('../models'); // Import the User model
// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// GET all items for a specific user
router.get('/user', validateToken, async (req, res) => {
  try {
    const userID = req.user.userID; // Get the user ID from the token

    const items = await Item.findAll({
      where: { userID: userID }
    });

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


router.post('/itemOwner', async (req, res) => {
  try {
    const { userID } = req.body;

    if (!userID) {
      return res.status(400).json({ message: 'User ID is required' });
    }

    // Fetch the user details using the userID
    const userdetails = await UserDetails.findByPk(userID);
    const user = await User.findOne({ where: { userID } });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Convert the profile picture to base64 if it exists
    let profilePicBase64 = null;
    if (userdetails && userdetails.profilePic) {
      profilePicBase64 = `data:image/png;base64,${userdetails.profilePic.toString('base64')}`;
    }

    // Return the necessary details
    res.json({
      userID: userdetails.userID,
      username: user.username,
      profilePic: profilePicBase64
    });

  } catch (err) {
    console.error('Error fetching item owner:', err);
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
      
      // Create the new item
      const newItem = await Item.create({ 
          name, 
          description, 
          price, 
          image, 
          category, 
          community, 
          condition, 
          listed_date, 
          userID 
      });

      // Credit points to the user for posting an item
      const pointsToCredit = 20; // Example: 20 points per item posted
      const userDetails = await UserDetails.findOne({ where: { userID } });

      if (!userDetails) {
          return res.status(404).json({ error: 'User not found' });
      }

      // Update user's points
      userDetails.points += pointsToCredit;
      userDetails.pointsEarned += pointsToCredit; // Add to pointsEarned
      userDetails.updateTier(); // Update tier based on new points total
      await userDetails.save();

      res.status(201).json({
          newItem,
          userDetails
      });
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
