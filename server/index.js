const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const db = require('./models');
const { createServer } = require('http');
const { Server } = require('socket.io');
require('dotenv').config();


const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
  },
});

app.use(bodyParser.json());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true,
}));


const port = process.env.APP_PORT || 3001;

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

// Attach Socket.IO to the app
app.set('socketio', io);

// Routes
const userRouter = require('./routes/user');
const userProfileRouter = require('./routes/userprofile');
const messageRouter = require('./routes/message');

app.use('/api/users', userRouter);
app.use('/api', userProfileRouter);
app.use('/api/messages', messageRouter);

io.on('connection', (socket) => {
  console.log('A user connected');
  socket.on('disconnect', () => {
    console.log('A user disconnected');
  });
});



const verificationRouter = require('./routes/verification');
app.use('/api', verificationRouter);

const passwordResetRouter = require('./routes/passwordreset');
app.use('/api', passwordResetRouter);
