const express = require('express');
const { Item, ItemImage, ChatRoom } = require('../models');
const multer = require('multer');
const router = express.Router();
const { validateToken } = require('../middlewares/auth');
const { UserDetails } = require('../models');
const { User } = require('../models');

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

router.get('/user', validateToken, async (req, res) => {
  try {
    const userID = req.user.userID;

    const items = await Item.findAll({
      where: { userID: userID },
      include: [{ model: ItemImage, as: 'images' }],
    });

    res.json(items);
  } catch (err) {
    console.error('Error fetching items:', err);
    res.status(500).json({ message: err.message });
  }
});

router.post('/otheruser', async (req, res) => {
  try {
    const { userID } = req.body;
    console.log('Fetching items for user ID:', userID);

    if (!userID) {
      return res.status(400).json({ message: 'User ID is required' });
    }

    const items = await Item.findAll({
      where: { userID: userID },
      include: [{ model: ItemImage, as: 'images' }],
    });

    console.log('Items fetched from database:', items);
    res.json(items);
  } catch (err) {
    console.error('Error fetching items:', err);
    res.status(500).json({ message: err.message });
  }
});

router.get('/all', async (req, res) => {
  console.log('Received request to fetch all items');
  try {
    const items = await Item.findAll({
      include: [{ model: ItemImage, as: 'images' }],
    });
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

    const userdetails = await UserDetails.findByPk(userID);
    const user = await User.findOne({ where: { userID } });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    let profilePicBase64 = null;
    if (userdetails && userdetails.profilePic) {
      profilePicBase64 = `data:image/png;base64,${userdetails.profilePic.toString('base64')}`;
    }

    res.json({
      userID: userdetails.userID,
      username: user.username,
      profilePic: profilePicBase64,
    });
  } catch (err) {
    console.error('Error fetching item owner:', err);
    res.status(500).json({ message: err.message });
  }
});

router.post('/', upload.array('images', 5), validateToken, async (req, res) => {
  try {
    const { name, description, price, category, community, condition } = req.body;
    const userID = req.user.userID;
    const listed_date = new Date();

    const newItem = await Item.create({
      name,
      description,
      price,
      category,
      community,
      condition,
      listed_date,
      userID,
    });

    const images = req.files;
    if (images) {
      const imagePromises = images.map((image) =>
        ItemImage.create({ itemId: newItem.listing_id, image: image.buffer })
      );
      await Promise.all(imagePromises);
    }
    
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
    
    res.status(201).json(newItem);
  } catch (err) {
    console.error('Error adding item:', err);
    res.status(400).json({ message: err.message });
  }
});

router.get('/:listing_id', async (req, res) => {
  try {
    const item = await Item.findByPk(req.params.listing_id, {
      include: [{ model: ItemImage, as: 'images' }],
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

router.patch('/:listing_id', validateToken, upload.array('images', 5), async (req, res) => {
  try {
      const { name, description, price, category, community, condition } = req.body;
      const images = req.files;

      const item = await Item.findByPk(req.params.listing_id);

      if (!item) {
          return res.status(404).json({ message: 'Item not found' });
      }

      // Update item data
      const updatedData = { name, description, price, category, community, condition };
      await item.update(updatedData);

      // Log updated data to ensure it's correct
      console.log('Updated item data:', updatedData);

      if (images && images.length > 0) {
          // Delete old images and create new ones
          await ItemImage.destroy({ where: { itemId: item.listing_id } });
          const imagePromises = images.map((image) =>
              ItemImage.create({ itemId: item.listing_id, image: image.buffer })
          );
          await Promise.all(imagePromises);
      }

      // Fetch the updated item with images
      const updatedItem = await Item.findByPk(req.params.listing_id, {
          include: [{ model: ItemImage, as: 'images' }],
      });

      // Log to ensure the correct item is being sent back
      console.log('Sending updated item to client:', updatedItem);

      res.json(updatedItem);
  } catch (err) {
      console.error('Error updating item:', err);
      res.status(400).json({ message: err.message });
  }
});

router.delete('/:listing_id', validateToken, async (req, res) => {
  try {
    // Set listing_id to null in associated chat rooms
    await ChatRoom.update(
      { listing_id: null },
      { where: { listing_id: req.params.listing_id } }
    );

    // Find and delete the item
    const item = await Item.findByPk(req.params.listing_id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    await item.destroy(); // This will cascade to ItemImage and other associated models

    res.status(200).json({ message: 'Item deleted successfully' });
  } catch (err) {
    console.error('Error deleting item:', err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;