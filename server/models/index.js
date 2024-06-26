'use strict';

const fs = require('fs');
const path = require('path');
const Sequelize = require('sequelize');
const process = require('process');
const basename = path.basename(__filename);
const db = {};

require('dotenv').config();

// Create sequelize instance using environment variables
const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
        host: process.env.DB_HOST,
        port: process.env.DB_PORT,
        dialect: 'mysql',
        logging: false,
        timezone: '+08:00',
    }
);

// Dynamically read all model files and initialize them
fs.readdirSync(__dirname)
    .filter(file => file.indexOf('.') !== 0 && file !== basename && file.slice(-3) === '.js')
    .forEach(file => {
        const modelPath = path.join(__dirname, file);
        const model = require(modelPath)(sequelize, Sequelize.DataTypes);
        
        if (!model || !model.name) {
            console.error(`Error loading model from file: ${file}. The model is not defined correctly.`);
            return;
        }

        db[model.name] = model;
    });

// Call associate method if it exists to set up relationships
Object.keys(db).forEach(modelName => {
    if (db[modelName].associate) {
        db[modelName].associate(db);
    }
});

// Export the initialized Sequelize instance and models
db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;

