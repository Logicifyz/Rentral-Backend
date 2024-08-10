const jwt = require('jsonwebtoken');
const db = require('../models');
require('dotenv').config();

const webSocketAuth = async (socket, next) => {
  const token = socket.handshake.auth.token; // Extract token from WebSocket handshake query
  console.log('WebSocket token:', token); // Debug log

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      console.log('Decoded token:', decoded); // Debug log

      const session = await db.Session.findOne({
        where: { session_id: token }
      });

      if (!session) {
        console.log('Session not found'); // Debug log
        return next(new Error('Authentication error'));
      }

      socket.user = decoded;
      next();
    } catch (error) {
      console.log('JWT verification failed:', error.message); // Debug log
      next(new Error('Authentication error'));
    }
  } else {
    console.log('Token not provided'); // Debug log
    next(new Error('Authentication error'));
  }
};

module.exports = webSocketAuth;
