// index.js
require('dotenv').config();

const db = require('./models');

const cors = require('cors');
const express = require('express');
const path = require('path'); // Import the path module
const bodyParser = require('body-parser');
const { sequelize } = require('./models'); // Adjust the import path as necessary
const itemRoutes = require('./routes/items');
const { createServer } = require('http');
const { Server } = require('socket.io');
const userRouter = require('./routes/user');
const messageRouter = require('./routes/message');
const passwordResetRouter = require('./routes/passwordreset');
const changePasswordRouter = require('./routes/changepassword');
const fileUploadRouter = require('./routes/fileupload');
const reportRouter = require('./routes/report');
const orderRouter = require('./routes/order');
const verificationRouter = require('./routes/verification');
const profileRouter = require('./routes/userprofile'); 
const webSocketAuth = require('./middlewares/websocketauth');

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3001',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
  },
});
app.use(cors());
app.use(bodyParser.json());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3001',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true,
}));

const port = process.env.APP_PORT || 3001;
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
app.use('/report', reportRouter);
const orderRouter = require("./routes/order");
app.use('/orders', orderRouter);
app.use('/api', verificationRouter);
app.use('/api', profileRouter);

const onlineUsers = new Map();

const updateOnlineUsers = () => {
  const onlineUsersList = Array.from(onlineUsers.keys());
  io.emit('online_users', onlineUsersList);
};

io.use(webSocketAuth).on('connection', (socket) => {
  console.log('A user connected:', socket.user);

  onlineUsers.set(socket.user.userID, true);
  updateOnlineUsers();

  socket.on('join_room', (room) => {
    socket.join(room);
    console.log(`User joined room: ${room}`);
  });

  socket.on('leave_room', (room) => {
    socket.leave(room);
    console.log(`User left room: ${room}`);
  });

  socket.on('disconnect', (reason) => {
    console.log('A user disconnected:', reason);

    onlineUsers.delete(socket.user.userID);
    updateOnlineUsers();
  });
});

app.set('socketio', io);

async function syncDatabaseAndStartServer() {
  try {
    await db.sequelize.sync({ alter: true });
    console.log('Database synchronized successfully');

    server.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });
  } catch (err) {
    console.error('Unable to synchronize the database:', err);
  }
}
  syncDatabaseAndStartServer();

  module.exports = app;
  