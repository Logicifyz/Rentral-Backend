const express = require('express');
const router = express.Router();
const Joi = require('joi');
const { Order, User } = require('../models');

const orderSchema = Joi.object({
    orderId: Joi.number().integer().positive().optional(),
    customerId: Joi.number().integer().positive().required(),
    products: Joi.array().items(
        Joi.object({
            productId: Joi.number().integer().positive().required(),
            quantity: Joi.number().integer().positive().required()
        })
    ).required(),
    category: Joi.string().max(100).required(),
    orderDateTime: Joi.date().default(Date.now),
    status: Joi.string().valid('Active', 'Completed', 'Cancelled').default('Active'),
    orderComments: Joi.string().allow(null, '')
});

// Create a new order
router.post('/', async (req, res) => {
    try {
        const { error } = orderSchema.validate(req.body);
        if (error) {
            return res.status(400).json({ message: "Validation error", error: error.details[0].message });
        }

        const user = await User.findByPk(req.body.customerId);
        if (!user) {
            return res.status(400).json({ message: "Customer ID not found" });
        }

        const newOrder = await Order.create(req.body);
        res.status(201).json(newOrder);
    } catch (error) {
        res.status(400).json({ message: "Error creating order", error: error.message });
    }
});

// Get all orders
router.get('/', async (req, res) => {
    try {
        const orders = await Order.findAll();
        res.status(200).json(orders);
    } catch (error) {
        res.status(500).json({ message: "Error retrieving orders", error: error.message });
    }
});

// Get a single order by ID
router.get('/:id', async (req, res) => {
    try {
        const order = await Order.findByPk(req.params.id);
        if (order) {
            res.status(200).json(order);
        } else {
            res.status(404).json({ message: "Order not found" });
        }
    } catch (error) {
        res.status(500).json({ message: "Error retrieving order", error: error.message });
    }
});

// Update status
router.patch('/:id', async (req, res) => {
    try {
        const { status } = req.body;
        const order = await Order.findByPk(req.params.id);
        if (order) {
            await order.update({ status });
            res.status(200).json(order);
        } else {
            res.status(404).json({ message: "Order not found" });
        }
    } catch (error) {
        res.status(500).json({ message: "Error updating order status", error: error.message });
    }
});

// Add comments to order
router.patch('/:id/comments', async (req, res) => {
    try {
        const { orderComments } = req.body;
        const order = await Order.findByPk(req.params.id);
        if (order) {
            await order.update({ orderComments });
            res.status(200).json(order);
        } else {
            res.status(404).json({ message: "Order not found" });
        }
    } catch (error) {
        res.status(500).json({ message: "Error updating order comments", error: error.message });
    }
});

// Update an order
router.put('/:id', async (req, res) => {
    try {
        const { error } = orderSchema.validate(req.body);
        if (error) {
            return res.status(400).json({ message: "Validation error", error: error.details[0].message });
        }

        const user = await User.findByPk(req.body.customerId);
        if (!user) {
            return res.status(400).json({ message: "Customer ID not found" });
        }

        const [updated] = await Order.update(req.body, {
            where: { orderId: req.params.id }
        });
        if (updated) {
            const updatedOrder = await Order.findByPk(req.params.id);
            res.status(200).json(updatedOrder);
        } else {
            res.status(404).json({ message: "Order not found" });
        }
    } catch (error) {
        res.status(500).json({ message: "Error updating order", error: error.message });
    }
});

// Delete an order
router.delete('/:id', async (req, res) => {
    try {
        const deleted = await Order.destroy({
            where: { orderId: req.params.id }
        });
        if (deleted) {
            res.status(204).json({ message: "Order deleted" });
        } else {
            res.status(404).json({ message: "Order not found" });
        }
    } catch (error) {
        res.status(500).json({ message: "Error deleting order", error: error.message });
    }
});

module.exports = router;
