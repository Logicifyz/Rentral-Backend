const express = require('express');
const cors = require('cors');
const { Sequelize, DataTypes } = require('sequelize');
const mysql = require('mysql2/promise');
const multer = require('multer');

const app = express();
app.use(cors());
app.use(express.json());

const dbConfig = {
  host: 'localhost',
  user: 'Rentral_DBADMIN',
  password: 'Rentral_DBADMIN',
  database: 'rentral'
};

// Create the database if it doesn't exist
const createDatabaseIfNotExists = async (dbConfig) => {
    try {
        const connection = await mysql.createConnection({
            host: dbConfig.host,
            user: dbConfig.user,
            password: dbConfig.password,
        });

        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\`;`);
        await connection.end();
    } catch (error) {
        console.error('Error creating database:', error);
        throw error;
    }
};

createDatabaseIfNotExists(dbConfig)
    .then(() => {
        const sequelize = new Sequelize(dbConfig.database, dbConfig.user, dbConfig.password, {
            host: dbConfig.host,
            dialect: 'mysql'
        });

        const Item = sequelize.define('Item', {
            listing_id: {
                type: DataTypes.UUID,
                defaultValue: DataTypes.UUIDV4,
                primaryKey: true
            },
            name: {
                type: DataTypes.STRING,
                allowNull: false
            },
            description: {
                type: DataTypes.TEXT,
                allowNull: false
            },
            price: {
                type: DataTypes.DECIMAL(10, 2),
                allowNull: false
            },
            image: {
                type: DataTypes.BLOB('long'),
                allowNull: true
            },
            category: {
                type: DataTypes.STRING,
                allowNull: false
            },
            community: {
                type: DataTypes.STRING,
                allowNull: false
            },
            condition: {
                type: DataTypes.STRING,
                allowNull: false
            },
            listed_date: {
                type: DataTypes.DATE,
                defaultValue: DataTypes.NOW,
                allowNull: false
            }
        }, {
            tableName: 'Items'
        });

        // Sync the model with the database
        sequelize.sync()
            .then(() => {
                console.log('Items table has been created.');
            })
            .catch(error => console.error('Unable to create table:', error));

        // Multer configuration for memory storage
        const upload = multer({
            storage: multer.memoryStorage(),
            limits: {
                fileSize: 10 * 1024 * 1024 // 10MB limit
            }
        });

        // Middleware to handle Multer errors
        const handleMulterError = (err, req, res, next) => {
            if (err instanceof multer.MulterError) {
                if (err.code === 'LIMIT_FILE_SIZE') {
                    return res.status(400).json({ message: 'File is too large. Max size is 10MB.' });
                }
                return res.status(400).json({ message: err.message });
            } else if (err) {
                return res.status(400).json({ message: err.message });
            }
            next();
        };

        // Get a single item
        app.get('/items/:id', async (req, res) => {
            try {
                const item = await Item.findByPk(req.params.id);
                if (item) {
                    res.json(item);
                } else {
                    res.status(404).json({ message: 'Item not found' });
                }
            } catch (error) {
                res.status(500).json({ message: "Error fetching item", error: error.message });
            }
        });

        // Get all items
        app.get('/items', async (req, res) => {
            try {
                const items = await Item.findAll();
                res.json(items);
            } catch (error) {
                res.status(500).json({ message: "Error fetching items", error: error.message });
            }
        });

        // Create a new item
        app.post('/items', upload.single('image'), handleMulterError, async (req, res) => {
            try {
                const itemData = { ...req.body };
                if (req.file) {
                    itemData.image = req.file.buffer;
                }
                const newItem = await Item.create(itemData);
                res.status(201).json(newItem);
            } catch (error) {
                console.error('Error creating item:', error);
                res.status(400).json({ message: "Error creating item", error: error.message });
            }
        });

        // Update an item
        app.put('/items/:id', upload.single('image'), handleMulterError, async (req, res) => {
            try {
                const updateData = { ...req.body };
                if (req.file) {
                    updateData.image = req.file.buffer;
                }
                const [updated] = await Item.update(updateData, {
                    where: { listing_id: req.params.id }
                });
                if (updated) {
                    const updatedItem = await Item.findByPk(req.params.id);
                    res.json(updatedItem);
                } else {
                    res.status(404).json({ message: 'Item not found' });
                }
            } catch (error) {
                console.error('Error updating item:', error);
                res.status(400).json({ message: "Error updating item", error: error.message });
            }
        });

        // Delete an item
        app.delete('/items/:id', async (req, res) => {
            try {
                const deleted = await Item.destroy({
                    where: { listing_id: req.params.id }
                });
                if (deleted) {
                    res.status(204).send("Item deleted");
                } else {
                    res.status(404).json({ message: 'Item not found' });
                }
            } catch (error) {
                res.status(500).json({ message: "Error deleting item", error: error.message });
            }
        });
    })
    .catch(error => {
        console.error('Error setting up the database:', error);
    });

module.exports = app;