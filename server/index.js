const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const db = require('./models');
require('dotenv').config();


const app = express();

app.use(bodyParser.json());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000', // Adjust according to your frontend URL
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));


const port = process.env.APP_PORT || 3001;

db.sequelize.sync({ alter: true })
  .then(() => {
    app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });
  })
  .catch((err) => {
    console.error('Unable to connect to the database:', err);
  });

// Routes
const userRouter = require('./routes/user');
const userProfileRouter = require('./routes/userprofile');
const messageRouter = require('./routes/message');

app.use('/api/users', userRouter);
app.use('/api', userProfileRouter);
app.use('/api/messages', messageRouter);
