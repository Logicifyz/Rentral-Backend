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

app.set('socketio', io);

const userRouter = require('./routes/user');
const messageRouter = require('./routes/message');

app.use('/api/users', userRouter);
app.use('/api/messages', messageRouter);

const webSocketAuth = require('./middlewares/websocketauth');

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

module.exports = app;
