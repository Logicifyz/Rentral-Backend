const express = require('express');
const cors = require('cors');
const { Sequelize } = require('sequelize');
const order = require('./routes/order');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Database connection
const sequelize = new Sequelize('rentral', 'Rentral_DBADMIN', 'Rentral_DBADMIN', {
  host: 'localhost',
  dialect: 'mysql'
});

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/orders', order);

// Start server
sequelize.sync().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});