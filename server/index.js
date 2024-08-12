require('dotenv').config();

const db = require('./models');
const cors = require('cors');
const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const { sequelize } = require('./models');
const itemRoutes = require('./routes/items');
const { createServer } = require('http');
const { Server } = require('socket.io');
const webSocketAuth = require('./middlewares/websocketauth');

// Importing Routes
const itemRoutes = require('./routes/items');
const userRouter = require('./routes/user');
const messageRouter = require('./routes/message');
const passwordResetRouter = require('./routes/passwordreset');
const changePasswordRouter = require('./routes/changepassword');
const fileUploadRouter = require('./routes/fileupload');
const reportRouter = require('./routes/report');
const orderRouter = require('./routes/order');
const verificationRouter = require('./routes/verification');
const profileRouter = require('./routes/userprofile');
const reviewsRouter = require('./routes/reviews');
const rewardRouter = require('./routes/reward'); // Reward Router
const { AsyncLocalStorage } = require('async_hooks');
const webSocketAuth = require('./middlewares/websocketauth');
const followRouter = require('./routes/follow');
const contactRouter = require('./routes/contactus');


// Initialize Express App
const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
  },
});

// Middleware Setup
app.use(cors());
app.use(bodyParser.json());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));


const port = process.env.APP_PORT || 3001;

// Middleware
app.use(bodyParser.json());

// Enable CORS for all origins
app.use(cors());

// Routes
app.use('/api', contactRouter);
app.use('/api', userRouter);
app.use('/api', profileRouter);
app.use('/api', verificationRouter);
app.use('/api', passwordResetRouter);
app.use('/api', changePasswordRouter);
app.use('/api', fileUploadRouter);
app.use('/api/messages', messageRouter);
app.use('/report', reportRouter);
app.use('/orders', orderRouter);  // ONLY changed this line to include '/api' prefix for orders
app.use('/items', itemRoutes);
app.use('/reviews', reviewsRouter);

app.use('/reward', rewardRouter);

// WebSocket Setup
app.use('/api', followRouter)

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

  socket.on('send_message', (message) => {
    io.to(message.room_id).emit('receive_message', message);
  });

  socket.on('new_offer', (offer) => {
    io.to(offer.room_id).emit('receive_offer', offer);
  });

  socket.on('update_offer', (updatedOffer) => {
    io.to(updatedOffer.room_id).emit('update_offer', updatedOffer);
  });

  socket.on('disconnect', (reason) => {
    console.log('A user disconnected:', reason);

    onlineUsers.delete(socket.user.userID);
    updateOnlineUsers();
  });
});

app.set('socketio', io);

// Sync Database and Start Server
async function syncDatabaseAndStartServer() {
  try {
    await db.sequelize.sync({ alter: true });
    console.log('Database synchronized successfully');

    const port = process.env.APP_PORT || 3001;
    server.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });
  } catch (err) {
    console.error('Unable to synchronize the database:', err);
  }
}

syncDatabaseAndStartServer();

module.exports = app;
