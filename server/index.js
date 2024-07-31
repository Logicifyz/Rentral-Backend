const express = require('express');
const bodyParser = require('body-parser'); // Middleware for parsing JSON bodies
const cors = require('cors'); // Middleware for enabling CORS
const db = require('./models'); // Import database models
const { createServer } = require('http'); // Import createServer from http module
const { Server } = require('socket.io'); // Import Server from socket.io
require('dotenv').config(); // Load environment variables from .env file

const app = express(); // Create an Express application
const server = createServer(app); // Create an HTTP server
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000', // Allow requests from the client URL
    methods: ['GET', 'POST', 'PUT', 'DELETE'], // Allowed HTTP methods
    credentials: true, // Allow credentials
  },
});

// Use bodyParser middleware to parse JSON bodies
app.use(bodyParser.json());

// Use CORS middleware to allow requests from the client URL
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000', // Allow requests from the client URL
  methods: ['GET', 'POST', 'PUT', 'DELETE'], // Allowed HTTP methods
  credentials: true, // Allow credentials
}));

const port = process.env.APP_PORT || 3001; // Set the port from environment variables or default to 3001

// Sync the database and start the server
async function syncDatabaseAndStartServer() {
  try {
    await db.sequelize.sync({ alter: true }); // This will alter tables as needed
    console.log('Database synchronized successfully');

    server.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });
  } catch (err) {
    console.error('Unable to synchronize the database:', err);
  }
}

syncDatabaseAndStartServer();

// Attach Socket.IO instance to the app for access in routes
app.set('socketio', io);

// Import routers for different routes
const userRouter = require('./routes/user');
const messageRouter = require('./routes/message');

// Use user routes for /api/users endpoint
app.use('/api/users', userRouter);

// Use message routes for /api/messages endpoint
app.use('/api/messages', messageRouter);

// Import WebSocket authentication middleware
const webSocketAuth = require('./middlewares/websocketauth');

// Middleware for WebSocket authentication
io.use(webSocketAuth).on('connection', (socket) => {
  console.log('A user connected:', socket.user); // Log when a user connects

  socket.on('join_room', (room) => {
    socket.join(room); // Join a specific room
    console.log(`User joined room: ${room}`);
  });

  socket.on('leave_room', (room) => {
    socket.leave(room); // Leave a specific room
    console.log(`User left room: ${room}`);
  });

  socket.on('disconnect', (reason) => {
    console.log('A user disconnected:', reason); // Log when a user disconnects
  });
});

module.exports = app; // Export the app for testing or further configuration
