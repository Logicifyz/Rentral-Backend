const bcrypt = require('bcrypt');
const { Product } = require('../models');
const express = require('express');
const router = express.Router();
const Joi = require('joi');

const productSchema = Joi.object({
    name: Joi.string().max(100).required().messages({
        'string.empty': 'Name is required.',
        'string.max': 'Name must be at most 100 characters long.'
    }),
    description: Joi.string().max(1000).required().messages({
        'string.empty': 'Description is required.',
        'string.max': 'Description must be at most 1000 characters long.'
    }),
    price: Joi.number().precision(2).required().messages({
        'number.empty': 'Price is required.',
        'number.precision': 'Price must have at most 2 decimal places.'
    }),
    stock: Joi.number().integer().min(0).required().messages({
        'number.empty': 'Stock is required.',
        'number.integer': 'Stock must be an integer.',
        'number.min': 'Stock must be at least 0.'
    }),
    category: Joi.string().max(50).required().messages({
        'string.empty': 'Category is required.',
        'string.max': 'Category must be at most 50 characters long.'
    }),
    renter_id: Joi.number().integer().required().messages({
        'number.empty': 'Seller ID is required.',
        'number.integer': 'Seller ID must be an integer.'
    })
});

router.get('/', async (req, res) => {
    const products = await Product.findAll();
    res.json(products);
});

router.get('/:id', async (req, res) => {
    const id = req.params.id;
    const product = await Product.findByPk(id);
    if (product) {
        res.json(product);
    } else {
        res.status(404).json({ message: 'Product not found' });
    }
});

router.post('/add', async (req, res) => {
    try {
        // Validate request data against the schema
        const data = await productSchema.validateAsync(req.body, { abortEarly: false });

        // Destructure the validated data
        const { name, description, price, stock, category, renter_id } = data;

        // Combine data with user id
        const newProduct = await Product.create({
            name,
            description,
            price,
            stock,
            category,
            renter_id
        });

        // Respond with success message
        res.status(201).json({
            message: `Product with id ${newProduct.product_id} added successfully.`
        });
    } catch (error) {
        // Handle validation errors
        const errorMessages = error.details.map(detail => detail.message);
        res.status(400).json({ message: 'Validation error', errors: errorMessages });
    }
});

router.get('/all', async (req, res) => {
    try {
        const products = await Product.findAll();
        res.status(200).json(products);
    } catch (error) {
        res.status(500).json({ message: 'Internal server error' });
    }
});

router.get('/get/:id', async (req, res) => {
    try {
        const product = await Product.findByPk(req.params.id);
        if (product) {
            res.status(200).json(product);
        } else {
            res.status(404).json({ message: 'Product not found' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Internal server error' });
    }
});

module.exports = router;
