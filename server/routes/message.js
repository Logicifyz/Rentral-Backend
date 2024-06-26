const express = require('express');
const { Message, User } = require('../models');
const { Op } = require('sequelize');
const router = express.Router();
const { validateToken } = require('../middlewares/auth');
const Joi = require('joi');

const messageSchema = Joi.object({
    content: Joi.string().required(),
    receiver_id: Joi.number().integer().required()
});

router.post('/', validateToken, async (req, res) => {
    try {
        const { content, receiver_id } = await messageSchema.validateAsync(req.body);

        // Check if receiver exists
        const receiver = await User.findByPk(receiver_id);
        if (!receiver) {
            return res.status(404).json({ message: 'Receiver not found' });
        }

        // Create the message
        const newMessage = await Message.create({
            content,
            sender_id: req.user.id,
            receiver_id
        });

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
                    { receiver_id: req.user.id }
                ]
            },
            include: [
                { model: User, as: 'sender', attributes: ['id', 'username'] },
                { model: User, as: 'receiver', attributes: ['id', 'username'] }
            ],
            order: [['createdAt', 'DESC']]
        });

        res.json(messages);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.delete('/:id', validateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const message = await Message.findByPk(id);

        if (!message) {
            return res.status(404).json({ message: 'Message not found' });
        }

        await message.destroy();
        res.status(200).json({ message: 'Message deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.put('/:id', validateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { text } = req.body;

        const message = await Message.findByPk(id);

        if (!message) {
            return res.status(404).json({ message: 'Message not found' });
        }

        message.text = text;
        await message.save();

        res.status(200).json({ message: 'Message updated successfully', message });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// GET /api/messages/:id - Get a specific message by ID
router.get('/:id', validateToken, async (req, res) => {
    try {
        const message = await Message.findOne({
            where: {
                id: req.params.id,
                [Op.or]: [
                    { sender_id: req.user.id },
                    { receiver_id: req.user.id }
                ]
            },
            include: [
                { model: User, as: 'sender', attributes: ['id', 'username'] },
                { model: User, as: 'receiver', attributes: ['id', 'username'] }
            ]
        });

        if (!message) {
            return res.status(404).json({ message: 'Message not found' });
        }

        res.json(message);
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
        console.error('Error retrieving conversation:', error);
        res.status(500).json({ error: 'Failed to retrieve conversation', details: error.message });
    }
});


module.exports = router;
