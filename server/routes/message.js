const express = require('express');
const { Message, User, ChatRoom } = require('../models'); // Import Message, User, and ChatRoom models
const { Op } = require('sequelize'); // Import Op from Sequelize for advanced query operators
const router = express.Router(); // Create a new router instance
const { validateToken } = require('../middlewares/auth'); // Import token validation middleware
const Joi = require('joi'); // Import Joi for input validation

// Define schema for message validation using Joi
const messageSchema = Joi.object({
  content: Joi.string().required(), // Content must be a string and is required
  receiver_id: Joi.number().integer().required(), // Receiver ID must be an integer and is required
});

// POST / API to send a message
router.post('/', validateToken, async (req, res) => {
  try {
    console.log('Received message data:', req.body); // Add this line to log the received data
    const { content, receiver_id } = await messageSchema.validateAsync(req.body); // Validate request body

    // Find the receiver user by ID
    const receiver = await User.findByPk(receiver_id);
    if (!receiver) {
      return res.status(404).json({ message: 'Receiver not found' }); // Return 404 if receiver not found
    }

    // Find or create a chat room for the two users
    const [chatRoom] = await ChatRoom.findOrCreate({
      where: {
        [Op.or]: [
          { user1_id: req.user.userID, user2_id: receiver_id },
          { user1_id: receiver_id, user2_id: req.user.userID }
        ]
      },
      defaults: {
        user1_id: req.user.userID,
        user2_id: receiver_id
      }
    });

    // Create a new message
    const newMessage = await Message.create({
      content,
      sender_id: req.user.userID, // Sender ID is obtained from the validated token
      receiver_id,
      room_id: chatRoom.room_id // Associate the message with the chat room
    });

    // Emit event via Socket.IO
    const room = chatRoom.room_id; // Define room name based on chat room ID
    const io = req.app.get('socketio'); // Get Socket.IO instance from the app
    io.to(room).emit('receive_message', newMessage); // Emit message to the room

    res.status(201).json({ message: 'Message sent successfully', newMessage }); // Respond with the new message
  } catch (error) {
    console.error('Error creating message:', error); // Add this line to log the error
    res.status(400).json({ message: error.message }); // Return 400 if validation fails
  }
});

// GET / API to get all messages for the authenticated user
router.get('/', validateToken, async (req, res) => {
  try {
    const chatRooms = await ChatRoom.findAll({
      where: {
        [Op.or]: [
          { user1_id: req.user.userID },
          { user2_id: req.user.userID }
        ]
      },
      include: [
        {
          model: User,
          as: 'user1',
          attributes: ['userID', 'username']
        },
        {
          model: User,
          as: 'user2',
          attributes: ['userID', 'username']
        },
        {
          model: Message,
          include: [
            { model: User, as: 'sender', attributes: ['userID', 'username'] },
            { model: User, as: 'receiver', attributes: ['userID', 'username'] }
          ]
        }
      ],
      order: [['created_at', 'DESC']]
    });

    res.json(chatRooms); // Respond with the list of chat rooms and their messages
  } catch (error) {
    res.status(500).json({ message: error.message }); // Return 500 if an error occurs
  }
});

// GET /conversation/:chatRoomId API to get conversation with a specific chat room
router.get('/conversation/:chatRoomId', validateToken, async (req, res) => {
  const { chatRoomId } = req.params; // Get chat room ID from request parameters

  try {
    const chatRoom = await ChatRoom.findOne({
      where: { room_id: chatRoomId },
      include: [
        {
          model: Message,
          include: [
            { model: User, as: 'sender', attributes: ['userID', 'username'] },
            { model: User, as: 'receiver', attributes: ['userID', 'username'] }
          ]
        },
        { model: User, as: 'user1', attributes: ['userID', 'username'] },
        { model: User, as: 'user2', attributes: ['userID', 'username'] }
      ],
      order: [[{ model: Message }, 'createdAt', 'ASC']]
    });

    if (!chatRoom) {
      return res.status(404).json({ error: 'Chat room not found' });
    }

    res.json(chatRoom); // Respond with the chat room including messages and users
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve conversation', details: error.message }); // Return 500 if an error occurs
  }
});

module.exports = router; // Export the router
