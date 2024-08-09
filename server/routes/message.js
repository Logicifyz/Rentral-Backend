const express = require('express');
const { Message, User, ChatRoom, Item, ItemImage } = require('../models'); // Ensure ItemImage is imported
const { Op } = require('sequelize');
const router = express.Router();
const { validateToken } = require('../middlewares/auth');
const Joi = require('joi');

// Define schema for message validation using Joi
const messageSchema = Joi.object({
  content: Joi.string().required(),
  receiver_id: Joi.number().integer().required(),
  listing_id: Joi.string().required(),
});

const updateMessageSchema = Joi.object({
  content: Joi.string().required(),
});

// POST /create-chat API to create a chat room
router.post('/create-chat', validateToken, async (req, res) => {
  try {
    const { receiver_id, listing_id } = req.body;

    // Find the receiver user by ID
    const receiver = await User.findByPk(receiver_id);
    if (!receiver) {
      return res.status(404).json({ message: 'Receiver not found' });
    }

    // Find the listing by ID
    const listing = await Item.findByPk(listing_id, {
      include: [{ model: ItemImage, as: 'images' }] // Include ItemImage when fetching the listing
    });
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    // Find or create a chat room for the two users and the specific listing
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
    const { content, receiver_id, listing_id } = await messageSchema.validateAsync(req.body);

    // Find the receiver user by ID
    const receiver = await User.findByPk(receiver_id);
    if (!receiver) {
      return res.status(404).json({ message: 'Receiver not found' });
    }

    // Find the listing by ID
    const listing = await Item.findByPk(listing_id, {
      include: [{ model: ItemImage, as: 'images' }] // Include ItemImage when fetching the listing
    });
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    // Find the chat room for the two users and the specific listing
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

    // Create a new message
    const newMessage = await Message.create({
      content,
      sender_id: req.user.userID,
      receiver_id,
      room_id: chatRoom.room_id,
    });

    // Emit event via Socket.IO
    const room = chatRoom.room_id;
    const io = req.app.get('socketio');
    io.to(room).emit('receive_message', newMessage);

    res.status(201).json({ message: 'Message sent successfully', newMessage });
  } catch (error) {
    console.error('Error creating message:', error);
    res.status(400).json({ message: error.message });
  }
});

// DELETE /:id API to delete a message
router.delete('/:id', validateToken, async (req, res) => {
  try {
    const message = await Message.findByPk(req.params.id);
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Check if the user deleting the message is the sender
    if (message.sender_id !== req.user.userID) {
      return res.status(403).json({ message: 'Not authorized to delete this message' });
    }

    await message.destroy();

    // Emit event via Socket.IO
    const io = req.app.get('socketio');
    io.to(message.room_id).emit('delete_message', { id: message.id });

    res.status(204).end(); // Respond with no content
  } catch (error) {
    console.error('Error deleting message:', error);
    res.status(500).json({ message: error.message });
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

    // Check if the user updating the message is the sender
    if (message.sender_id !== req.user.userID) {
      return res.status(403).json({ message: 'Not authorized to update this message' });
    }

    message.content = content;
    await message.save();

    // Emit event via Socket.IO
    const io = req.app.get('socketio');
    io.to(message.room_id).emit('update_message', message);

    res.status(200).json({ message: 'Message updated successfully', updatedMessage: message });
  } catch (error) {
    console.error('Error updating message:', error);
    res.status(400).json({ message: error.message });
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
          model: User,
          as: 'user2',
          attributes: ['userID', 'username'],
        },
        {
          model: Item,
          attributes: ['listing_id', 'name', 'price'],
          include: [{ model: ItemImage, as: 'images' }] // Include ItemImage here
        },
        {
          model: Message,
          include: [
            { model: User, as: 'sender', attributes: ['userID', 'username'] },
            { model: User, as: 'receiver', attributes: ['userID', 'username'] },
          ],
        },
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
          include: [{ model: ItemImage, as: 'images' }] // Include ItemImage here
        },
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

module.exports = router;
