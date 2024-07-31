const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
require('dotenv').config();

const app = express();
const db = require('./models');

// Middleware
app.use(bodyParser.json());

// Enable CORS for all origins
app.use(cors());

// Sync Database
db.sequelize.sync({ alter: true })
  .then(() => {
    const port = process.env.APP_PORT || 3001;
    app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });
  })
  .catch((err) => {
    console.error('Unable to connect to the database:', err);
  });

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
