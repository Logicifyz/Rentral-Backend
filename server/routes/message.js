// routes/message.js
const express = require('express');
const { Message, User } = require('../models');
const { Op } = require('sequelize');
const router = express.Router();
const { validateToken } = require('../middlewares/auth');
const Joi = require('joi');

const messageSchema = Joi.object({
  content: Joi.string().required(),
  receiver_id: Joi.number().integer().required(),
});

router.post('/', validateToken, async (req, res) => {
  try {
    const { content, receiver_id } = await messageSchema.validateAsync(req.body);

    const receiver = await User.findByPk(receiver_id);
    if (!receiver) {
      return res.status(404).json({ message: 'Receiver not found' });
    }

    const newMessage = await Message.create({
      content,
      sender_id: req.user.id,
      receiver_id,
    });

    // Emit event via Socket.IO
    const io = req.app.get('socketio');
    io.emit('receive_message', newMessage);

    res.status(201).json({ message: 'Message sent successfully', newMessage });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.get('/', validateToken, async (req, res) => {
  try {
    const messages = await Message.findAll({
      where: {
        [Op.or]: [
          { sender_id: req.user.id },
          { receiver_id: req.user.id },
        ],
      },
      include: [
        { model: User, as: 'sender', attributes: ['id', 'username'] },
        { model: User, as: 'receiver', attributes: ['id', 'username'] },
      ],
      order: [['createdAt', 'DESC']],
    });

    const chats = [];

    // Group messages by chat
    messages.forEach((message) => {
      const chat = chats.find(
        (chat) =>
          chat.receiver.id === message.receiver_id ||
          chat.receiver.id === message.sender_id
      );
      if (chat) {
        chat.messages.push(message);
      } else {
        chats.push({
          id: message.receiver_id,
          receiver: {
            id: message.receiver_id,
            username: message.receiver_id === req.user.id ? message.sender.username : message.receiver.username,
          },
          messages: [message],
        });
      }
    });

    res.json(chats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/conversation/:receiverId', validateToken, async (req, res) => {
  const { receiverId } = req.params;

  try {
    const messages = await Message.findAll({
      where: {
        [Op.or]: [
          { sender_id: req.user.id, receiver_id: receiverId },
          { sender_id: receiverId, receiver_id: req.user.id }
        ]
      },
      include: [
        { model: User, as: 'sender', attributes: ['id', 'username'] },
        { model: User, as: 'receiver', attributes: ['id', 'username'] }
      ],
      order: [['createdAt', 'ASC']]
    });

    res.json(messages);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve conversation', details: error.message });
  }
});

module.exports = router;