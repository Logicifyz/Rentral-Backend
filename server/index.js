const express = require('express');
const cors = require('cors');
const { Sequelize } = require('sequelize');
const review = require('./routes/review');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Ensure uploads directory exists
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
app.use('/uploads', express.static(uploadsDir));

// Routes
app.use('/api/reviews', review);

// Start server
sequelize.sync().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});