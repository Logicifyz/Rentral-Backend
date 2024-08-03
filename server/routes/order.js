// routes/orders.js
const express = require('express');
const router = express.Router();
const { Order, User, Item } = require('../models');


// Create a new order
router.post('/', async (req, res) => {
    try {
        const { listingId, renterId, renteeId, dateOfOrder, status } = req.body;
        console.log(req.body); // Log request body for debugging

        const newOrder = await Order.create({
            listingId,
            renterId,
            renteeId,
            dateOfOrder: dateOfOrder || new Date(),
            status: status || 'active'
        });

        res.status(201).json(newOrder);
    } catch (error) {
        console.error('Error creating order:', error); // Log error for debugging
        res.status(500).json({ error: error.message });
    }
});

// Get all orders
router.get('/', async (req, res) => {
    try {
      const orders = await Order.findAll({
        include: [
          { model: Item, as: 'Item', attributes: ['name', 'category', 'price'] },
          { model: User, as: 'renter', attributes: ['username'] },
          { model: User, as: 'rentee', attributes: ['username'] }
        ]
      });
      res.json(orders);
    } catch (error) {
      console.error('Error fetching orders:', error);
      res.status(500).json({ error: 'Failed to fetch orders' });
    }
  });
  

// Get order by ID
router.get('/:id', async (req, res) => {
    try {
        const order = await Order.findByPk(req.params.id);
        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }
        res.status(200).json(order);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update an order
router.put('/:id', async (req, res) => {
    try {
        const { status } = req.body;
        const order = await Order.findByPk(req.params.id);
        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }
        order.status = status;
        await order.save();
        res.status(200).json(order);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete an order
router.delete('/:id', async (req, res) => {
    try {
        const order = await Order.findByPk(req.params.id);
        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }
        await order.destroy();
        res.status(200).json({ message: 'Order deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
