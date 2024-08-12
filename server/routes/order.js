const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const { Order, ChatRoom, Message, Item, User, ItemImage } = require('../models');

// Create a new order (rental offer)
router.post('/', async (req, res) => {
    try {
        const { listingId, renterId, renteeId, offerAmount, room_id } = req.body;

        if (!listingId || !renterId || !renteeId || !offerAmount || !room_id) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // Check if there's an existing pending or accepted offer for the same listing and users
        const existingOrder = await Order.findOne({
            where: {
                listingId,
                renterId,
                renteeId,
                room_id,
                offerStatus: { [Op.in]: ['pending', 'accepted'] },
            }
        });

        if (existingOrder) {
            return res.status(400).json({ error: 'There is already a pending or accepted offer.' });
        }

        const newOrder = await Order.create({
            listingId,
            renterId,
            renteeId,
            dateOfOrder: new Date(),
            status: null,
            offerStatus: 'pending',
            offerAmount: parseFloat(offerAmount),
            room_id,
        });

        // Now, create a corresponding message in the Messages table
        await Message.create({
            content: `Made offer $${newOrder.offerAmount}`,
            sender_id: renterId,
            receiver_id: renteeId,
            room_id: room_id,
            type: 'offer',
            status: 'sent',
            listing_id: listingId,
        });

        const io = req.app.get('socketio');
        io.to(room_id).emit('new_offer', newOrder);

        res.status(201).json(newOrder);
    } catch (error) {
        console.error('Error creating order:', error);
        res.status(500).json({ error: error.message });
    }
});

// Update an order (Accept/Decline/Complete/Cancel)
router.put('/:id', async (req, res) => {
    try {
        const { status, offerStatus, offerAmount } = req.body;
        const order = await Order.findByPk(req.params.id);

        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }

        if (status !== undefined) order.status = status;
        if (offerStatus !== undefined) order.offerStatus = offerStatus;
        if (offerAmount !== undefined) order.offerAmount = offerAmount;

        await order.save();

        // Determine the content based on the action taken
        let content = '';
        let sender_id = null;
        let receiver_id = null;

        if (offerStatus === 'accepted') {
            content = `Offer accepted: $${order.offerAmount}`;
            sender_id = order.renteeId;
            receiver_id = order.renterId;
        } else if (offerStatus === 'declined') {
            content = `Offer declined: $${order.offerAmount}`;
            sender_id = order.renteeId;
            receiver_id = order.renterId;
        } else if (offerStatus === 'cancelled') {
            content = 'Offer cancelled';
            sender_id = order.renterId;
            receiver_id = order.renteeId;
        } else if (status === 'completed') {
            content = `Rental completed! Leave a review!`;
            sender_id = order.renteeId;
            receiver_id = order.renterId;
        } else if (status === 'cancelled') {
            content = `Rental cancelled`;
            sender_id = order.renteeId;
            receiver_id = order.renterId;
        } else if (offerStatus === 'pending' && order.offerAmount !== undefined) {
            content = `Offer edited, New Offer: $${order.offerAmount}`;
            sender_id = order.renterId;
            receiver_id = order.renteeId;
        }

        const newMessage = await Message.create({
            content,
            sender_id: sender_id,
            receiver_id: receiver_id,
            room_id: order.room_id,
            type: 'offer',
            listing_id: order.listingId,
        });

        // Emit the updated order via WebSocket so that all connected clients get the update.
        const io = req.app.get('socketio');
        io.to(order.room_id).emit('update_offer', { order, message: newMessage });

        res.status(200).json(order);
    } catch (error) {
        console.error('Error updating order:', error);
        res.status(500).json({ error: error.message });
    }
});

// Add this route in your Express router (e.g., orders.js)
router.get('/', async (req, res) => {
    try {
        const orders = await Order.findAll({
            include: [
                {
                    model: Item,
                    as: 'item',
                    include: [{ model: ItemImage, as: 'images' }]
                },
                { model: User, as: 'renter' },
                { model: User, as: 'rentee' },
                { model: ChatRoom, as: 'chatRoom' }
            ]
        });
        res.status(200).json(orders);
    } catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json({ error: 'Failed to fetch orders', details: error.message });
    }
});


// Fetch active rentals for a specific user
router.get('/user/:userId/active-rentals', async (req, res) => {
    try {
        const userId = req.params.userId;
        const activeRentals = await Order.findAll({
            where: {
                renterId: userId,  // Only include orders where the user is the renter
                status: 'active'
            },
            include: [
                {
                    model: Item,
                    as: 'item',
                    include: [{ model: ItemImage, as: 'images' }]
                },
                { model: User, as: 'renter' },
                { model: User, as: 'rentee' },
                { model: ChatRoom, as: 'chatRoom' }
            ]
        });
        res.status(200).json(activeRentals);
    } catch (error) {
        console.error('Error fetching active rentals:', error.stack);
        res.status(500).json({ error: 'Failed to fetch active rentals', details: error.message });
    }
});

module.exports = router;
