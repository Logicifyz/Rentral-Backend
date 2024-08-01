// index.js
require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const bodyParser = require('body-parser');
const { sequelize } = require('./models');

const itemRoutes = require('./routes/items');
const reviewRoutes = require('./routes/reviews');
const userRoutes = require('./routes/user');
const userProfileRouter = require('./routes/userprofile');
const verificationRouter = require('./routes/verification');
const passwordResetRouter = require('./routes/passwordreset');
const changePasswordRouter = require('./routes/changepassword');
const fileUploadRouter = require('./routes/fileupload');
const reportRouter = require("./routes/report");
const orderRouter = require("./routes/order");

const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Static file serving
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/items', itemRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/users', userRoutes);
app.use('/api', userProfileRouter);
app.use('/api', verificationRouter);
app.use('/api', passwordResetRouter);
app.use('/api', changePasswordRouter);
app.use('/api', fileUploadRouter);
app.use("/report", reportRouter);
app.use("/orders", orderRouter);

// Basic route for testing
app.get('/', (req, res) => {
  res.json({ message: 'Welcome to the API' });
});

const port = process.env.PORT || 3001;

// start server
app.listen(port, async () => {
  console.log(`Server started on http://localhost:${port}`);
  try {
    await sequelize.authenticate();
    console.log('Database connection has been established successfully.');
  } catch (error) {
    console.error('Unable to connect to the database:', error);
  }
});

module.exports = app;
