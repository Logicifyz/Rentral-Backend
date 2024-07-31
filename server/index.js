// index.js
require('dotenv').config();

const db = require('./models');

const cors = require('cors');
const express = require('express');
const path = require('path'); // Import the path module
const bodyParser = require('body-parser');
const { sequelize } = require('./models'); // Adjust the import path as necessary
const itemRoutes = require('./routes/items');

const app = express();

app.use(cors());
app.use(bodyParser.json());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Middleware
app.use(bodyParser.json());

// Enable CORS for all origins
app.use(cors());

// Routes
const userRouter = require('./routes/user');
app.use('/api', userRouter);

const userProfileRouter = require('./routes/userprofile');
app.use('/api', userProfileRouter);

const verificationRouter = require('./routes/verification');
app.use('/api', verificationRouter);

const passwordResetRouter = require('./routes/passwordreset');
app.use('/api', passwordResetRouter);

const changePasswordRouter = require('./routes/changepassword');
app.use('/api', changePasswordRouter);

const fileUploadRouter = require('./routes/fileupload');
app.use('/api', fileUploadRouter);

app.use('/items', itemRoutes);
app.use('/user', userRouter);

const reportRouter = require("./routes/report");
app.use("/report", reportRouter);

const orderRouter = require("./routes/order");
app.use("/orders", orderRouter);

const port = process.env.APP_PORT || 3001; // Provide a default port

sequelize.sync({ alter: true })
  .then(() => {
    app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });
  })
  .catch(err => {
    console.error('Unable to connect to the database:', err);
  });
