require('dotenv').config();

const express = require('express');
const path = require('path'); // Import the path module
const bodyParser = require('body-parser');
const cors = require('cors');
const { sequelize } = require('./models'); // Adjust the import path as necessary

const itemRoutes = require('./routes/items');
const userRoutes = require('./routes/user');
const reviewRoutes = require('./routes/reviews');

const app = express();

// Middleware
app.use(cors()); // Enable CORS for all origins
app.use(bodyParser.json({limit: '50mb'}));
app.use(bodyParser.urlencoded({limit: '50mb', extended: true}));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api', userRoutes);
app.use('/api', itemRoutes);
app.use('/api', reviewRoutes);

const port = process.env.APP_PORT || 3000; // Provide a default port

sequelize.sync({ alter: true })
  .then(() => {
    app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });
  })
  .catch(err => {
    console.error('Unable to connect to the database:', err);
  });

// Export the app object
module.exports = app;
