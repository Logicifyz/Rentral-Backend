const express = require('express');
const { Message, User, ChatRoom, Item, ItemImage, Order, UserDetails } = require('../models'); // Ensure ItemImage and Order are imported
const { Op } = require('sequelize');
const router = express.Router();
const { validateToken } = require('../middlewares/auth');
const Joi = require('joi');

// Define schema for message validation using Joi
const messageSchema = Joi.object({
  content: Joi.string().required(),
  receiver_id: Joi.number().integer().required(),
  listing_id: Joi.string().required(),
  type: Joi.string().valid('text', 'offer').default('text')
});

const updateMessageSchema = Joi.object({
  content: Joi.string().required(),
});

router.post('/create-chat', validateToken, async (req, res) => {
  try {
      const { receiver_id, listing_id } = req.body;

      const receiver = await User.findByPk(receiver_id);
      if (!receiver) {
          return res.status(404).json({ message: 'Receiver not found' });
      }

      const listing = await Item.findByPk(listing_id, {
          include: [{ model: ItemImage, as: 'images' }] // Include ItemImage when fetching the listing
      });
      if (!listing) {
          return res.status(404).json({ message: 'Listing not found' });
      }

      const [chatRoom] = await ChatRoom.findOrCreate({
          where: {
              [Op.and]: [
                  { listing_id },
                  {
                      [Op.or]: [
                          { user1_id: req.user.userID, user2_id: receiver_id },
                          { user1_id: receiver_id, user2_id: req.user.userID },
                      ],
                  },
              ],
          },
          defaults: {
              user1_id: req.user.userID,
              user2_id: receiver_id,
              listing_id,
          },
      });

      res.status(201).json({ message: 'Chat room created successfully', chatRoom });
  } catch (error) {
      console.error('Error creating chat room:', error);
      res.status(400).json({ message: error.message });
  }
});

// POST / API to send a message
router.post('/', validateToken, async (req, res) => {
  try {
    const { content, receiver_id, listing_id, type } = await messageSchema.validateAsync(req.body);

    const receiver = await User.findByPk(receiver_id);
    if (!receiver) {
      return res.status(404).json({ message: 'Receiver not found' });
    }

    const listing = await Item.findByPk(listing_id, {
      include: [{ model: ItemImage, as: 'images' }] // Include ItemImage when fetching the listing
    });
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    const chatRoom = await ChatRoom.findOne({
      where: {
        listing_id,
        [Op.or]: [
          { user1_id: req.user.userID, user2_id: receiver_id },
          { user1_id: receiver_id, user2_id: req.user.userID },
        ],
      },
    });

    if (!chatRoom) {
      return res.status(404).json({ message: 'Chat room not found' });
    }

    const newMessage = await Message.create({
      content,
      sender_id: req.user.userID,
      receiver_id,
      room_id: chatRoom.room_id,
      type: type || 'text', // Default to 'text' if type is not provided
    });

    const io = req.app.get('socketio');
    io.to(chatRoom.room_id).emit('receive_message', newMessage);

    return res.status(201).json({ message: 'Message sent successfully', newMessage });
  } catch (error) {
    console.error('Error creating message:', error);
    return res.status(400).json({ message: error.message });
  }
});

// PUT /:id API to update a message
router.put('/:id', validateToken, async (req, res) => {
  try {
    const { content } = await updateMessageSchema.validateAsync(req.body);

    const message = await Message.findByPk(req.params.id);
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    if (message.sender_id !== req.user.userID) {
      return res.status(403).json({ message: 'Not authorized to update this message' });
    }

    message.content = content;
    await message.save();

    const io = req.app.get('socketio');
    io.to(message.room_id).emit('update_message', message);

    return res.status(200).json({ message: 'Message updated successfully', updatedMessage: message });
  } catch (error) {
    console.error('Error updating message:', error);
    return res.status(400).json({ message: error.message });
  }
});

// DELETE /:id API to delete a message
router.delete('/:id', validateToken, async (req, res) => {
  try {
    const message = await Message.findByPk(req.params.id);
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    if (message.sender_id !== req.user.userID) {
      return res.status(403).json({ message: 'Not authorized to delete this message' });
    }

    await message.destroy();

    const io = req.app.get('socketio');
    io.to(message.room_id).emit('delete_message', { id: message.id });

    return res.status(204).end();
  } catch (error) {
    console.error('Error deleting message:', error);
    return res.status(500).json({ message: error.message });
  }
});

// GET / API to get all messages for the authenticated user
router.get('/', validateToken, async (req, res) => {
  try {
    const chatRooms = await ChatRoom.findAll({
      where: {
        [Op.or]: [
          { user1_id: req.user.userID },
          { user2_id: req.user.userID },
        ],
      },
      include: [
        {
          model: User,
          as: 'user1',
          attributes: ['userID', 'username'],
        },
        {
          model: User, as: 'user2', attributes: ['userID', 'username'],
        },
        {
          model: Item,
          attributes: ['listing_id', 'name', 'price'],
          include: [{ model: ItemImage, as: 'images' }]
        },
        {
          model: Message,
          include: [
            { model: User, as: 'sender', attributes: ['userID', 'username'] },
            { model: User, as: 'receiver', attributes: ['userID', 'username'] },
          ],
        },
        {
          model: Order,
          attributes: ['orderid', 'offerAmount', 'offerStatus', 'status', 'renterId', 'renteeId'],
        }
      ],
      order: [['created_at', 'DESC']],
    });

    res.json(chatRooms);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /conversation/:chatRoomId API to get conversation with a specific chat room
router.get('/conversation/:chatRoomId', validateToken, async (req, res) => {
  const { chatRoomId } = req.params;

  try {
    const chatRoom = await ChatRoom.findOne({
      where: { room_id: chatRoomId },
      include: [
        {
          model: Message,
          include: [
            { model: User, as: 'sender', attributes: ['userID', 'username'] },
            { model: User, as: 'receiver', attributes: ['userID', 'username'] },
          ],
        },
        { model: User, as: 'user1', attributes: ['userID', 'username'] },
        { model: User, as: 'user2', attributes: ['userID', 'username'] },
        {
          model: Item,
          attributes: ['listing_id', 'name', 'price'],
          include: [{ model: ItemImage, as: 'images' }]
        },
        {
          model: Order,
          attributes: ['orderid', 'offerAmount', 'offerStatus', 'status', 'renterId', 'renteeId'],
        }
      ],
      order: [[{ model: Message }, 'createdAt', 'ASC']],
    });

    if (!chatRoom) {
      return res.status(404).json({ error: 'Chat room not found' });
    }

    res.json(chatRoom);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve conversation', details: error.message });
  }
});

// Add a new route for fetching profile pictures
router.post('/profile-picture', async (req, res) => {
  try {
    const { userID } = req.body;

    if (!userID) {
      return res.status(400).json({ message: 'User ID is required' });
    }

    const userDetails = await UserDetails.findByPk(userID);
    const user = await User.findOne({ where: { userID } });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    let profilePicBase64 = null;
    if (userDetails && userDetails.profilePic) {
      profilePicBase64 = `data:image/png;base64,${userDetails.profilePic.toString('base64')}`;
    }

    res.json({
      userID: user.userID,
      username: user.username,
      profilePic: profilePicBase64,
    });
  } catch (err) {
    console.error('Error fetching user profile picture:', err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
