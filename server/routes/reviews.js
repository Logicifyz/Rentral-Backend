// review.js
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

        const Review = sequelize.define("Review", {
            reviewID: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true,
                allowNull: false
            },
            userID: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            listing_id: {
                type: DataTypes.UUID,
                defaultvalues: DataTypes.UUIDV4,
                allowNull: false,
            },
            rating: {
                type: DataTypes.INTEGER,
                allowNull: false
            },
            title: {
                type: DataTypes.STRING(100),
                allowNull: false
            },
            description: {
                type: DataTypes.STRING(1000),
                allowNull: false
            },
            image_url: {
                type: DataTypes.TEXT('long'),
                allowNull: true
            },
        }, {
            tableName: 'Reviews',
            timestamps: true
        });

        // Sync the model with the database
        sequelize.sync()
            .then(() => {
                console.log('Reviews table has been created.');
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
                    return res.status(400).json({ message: 'File is too large. Max size is 5MB.' });
                }
                return res.status(400).json({ message: err.message });
            } else if (err) {
                return res.status(400).json({ message: err.message });
            }
            next();
        };

        // Get a single review
        app.get('/reviews/:id', async (req, res) => {
            try {
                const review = await Review.findByPk(req.params.id);
                if (review) {
                    res.json(review);
                } else {
                    res.status(404).json({ message: 'Review not found' });
                }
            } catch (error) {
                res.status(500).json({ message: "Error fetching review", error: error.message });
            }
        });

        // Get all reviews
        app.get('/reviews', async (req, res) => {
            try {
                const reviews = await Review.findAll();
                res.json(reviews);
            } catch (error) {
                res.status(500).json({ message: "Error fetching reviews", error: error.message });
            }
        });

        // Create a new review with base64 image
        app.post('/reviews', upload.single('image'), handleMulterError, async (req, res) => {
            try {
                let imageData = null;
                if (req.file) {
                    const base64Image = req.file.buffer.toString('base64');
                    imageData = `data:${req.file.mimetype};base64,${base64Image}`;
                }

                const newReview = await Review.create({
                    ...req.body,
                    image_url: imageData
                });
                res.status(201).json(newReview);
            } catch (error) {
                console.error('Error creating review:', error);
                res.status(400).json({ message: "Error creating review", error: error.message });
            }
        });

        // Update a review with base64 image
        app.put('/reviews/:id', upload.single('image'), handleMulterError, async (req, res) => {
            try {
                const updateData = { ...req.body };
                if (req.file) {
                    const base64Image = req.file.buffer.toString('base64');
                    updateData.image_url = `data:${req.file.mimetype};base64,${base64Image}`;
                }

                const [updated] = await Review.update(updateData, {
                    where: { id: req.params.id }
                });
                if (updated) {
                    const updatedReview = await Review.findByPk(req.params.id);
                    res.json(updatedReview);
                } else {
                    res.status(404).json({ message: 'Review not found' });
                }
            } catch (error) {
                console.error('Error updating review:', error);
                res.status(400).json({ message: "Error updating review", error: error.message });
            }
        });

        // Delete a review
        app.delete('/reviews/:id', async (req, res) => {
            try {
                const deleted = await Review.destroy({
                    where: { id: req.params.id }
                });
                if (deleted) {
                    res.status(204).send("Review deleted");
                } else {
                    res.status(404).json({ message: 'Review not found' });
                }
            } catch (error) {
                res.status(500).json({ message: "Error deleting review", error: error.message });
            }
        });
    })
    .catch(error => {
        console.error('Error setting up the database:', error);
    });
    

module.exports = app;
