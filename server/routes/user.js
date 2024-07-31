const express = require('express');
const cors = require('cors');
const { Sequelize, DataTypes } = require('sequelize');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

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

        const User = sequelize.define("User", {
            userID: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true
            },
            username: {
                type: DataTypes.STRING(50),
                allowNull: false
            },
            email: {
                type: DataTypes.STRING(50),
                allowNull: false,
                unique: true
            },
            password: {
                type: DataTypes.STRING(100),
                allowNull: false
            },
            role: {
                type: DataTypes.STRING(10),
                allowNull: false
            },
            verified: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: false
            },
            verificationCode: {
                type: DataTypes.STRING,
                allowNull: true
            },
            verificationCodeSentAt: {
                type: DataTypes.DATE,
                allowNull: true
            },
            resetVerificationCode: {
                type: DataTypes.STRING,
                allowNull: true
            },
        }, {
            tableName: 'Users',
            timestamps: true
        });

        // Sync the model with the database
        sequelize.sync()
            .then(() => {
                console.log('Users table has been created.');
            })
            .catch(error => console.error('Unable to create table:', error));

        // Get a single user
        app.get('/users/:id', async (req, res) => {
            try {
                const user = await User.findByPk(req.params.id);
                if (user) {
                    // Remove sensitive information
                    const { password, verificationCode, resetVerificationCode, ...safeUser } = user.toJSON();
                    res.json(safeUser);
                } else {
                    res.status(404).json({ message: 'User not found' });
                }
            } catch (error) {
                res.status(500).json({ message: "Error fetching user", error: error.message });
            }
        });

        // Get all users
        app.get('/users', async (req, res) => {
            try {
                const users = await User.findAll({
                    attributes: { exclude: ['password', 'verificationCode', 'resetVerificationCode'] }
                });
                res.json(users);
            } catch (error) {
                res.status(500).json({ message: "Error fetching users", error: error.message });
            }
        });

        // Create a new user
        app.post('/users', async (req, res) => {
            try {
                const { password, ...userData } = req.body;
                const hashedPassword = await bcrypt.hash(password, 10);
                const newUser = await User.create({
                    ...userData,
                    password: hashedPassword
                });
                const { password: _, ...safeUser } = newUser.toJSON();
                res.status(201).json(safeUser);
            } catch (error) {
                console.error('Error creating user:', error);
                res.status(400).json({ message: "Error creating user", error: error.message });
            }
        });

        // Update a user
        app.put('/users/:id', async (req, res) => {
            try {
                const { password, ...updateData } = req.body;
                if (password) {
                    updateData.password = await bcrypt.hash(password, 10);
                }
                const [updated] = await User.update(updateData, {
                    where: { userID: req.params.id }
                });
                if (updated) {
                    const updatedUser = await User.findByPk(req.params.id);
                    const { password: _, verificationCode, resetVerificationCode, ...safeUser } = updatedUser.toJSON();
                    res.json(safeUser);
                } else {
                    res.status(404).json({ message: 'User not found' });
                }
            } catch (error) {
                console.error('Error updating user:', error);
                res.status(400).json({ message: "Error updating user", error: error.message });
            }
        });

        // Delete a user
        app.delete('/users/:id', async (req, res) => {
            try {
                const deleted = await User.destroy({
                    where: { userID: req.params.id }
                });
                if (deleted) {
                    res.status(204).send("User deleted");
                } else {
                    res.status(404).json({ message: 'User not found' });
                }
            } catch (error) {
                res.status(500).json({ message: "Error deleting user", error: error.message });
            }
        });
    })
    .catch(error => {
        console.error('Error setting up the database:', error);
    });

module.exports = app;