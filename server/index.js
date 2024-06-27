const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const cors = require('cors');
const jwt = require('jsonwebtoken'); // Add this line

const app = express();
const port = 3001;
const JWT_SECRET = 'your-secret-key'; // Replace with a secure secret key

// Middleware
app.use(express.json());
app.use(cors());

// MySQL connection
const dbConfig = {
  host: 'localhost',
  user: 'Rentral_DBADMIN',
  password: 'Rentral_DBADMIN',
  database: 'rentral'
};

let dbConnection;

async function initializeDatabase() {
  try {
    dbConnection = await mysql.createConnection(dbConfig);
    console.log('Connected to database.');

    const createUsersTable = `
      CREATE TABLE IF NOT EXISTS users (
        user_id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(255) NOT NULL UNIQUE,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    await dbConnection.execute(createUsersTable);
    console.log('Users table created or already exists.');
  } catch (err) {
    console.error('Error initializing database:', err);
    process.exit(1);
  }
}

initializeDatabase();

// Middleware to verify JWT token
const verifyToken = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) return res.status(403).json({ error: 'No token provided' });

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) return res.status(401).json({ error: 'Invalid token' });
    req.userId = decoded.id;
    next();
  });
};

app.post('/register', async (req, res) => {
  const { username, email, password } = req.body;
  
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await dbConnection.execute(
      'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
      [username, email, hashedPassword]
    );
    const token = jwt.sign({ id: result.insertId }, JWT_SECRET, { expiresIn: '1h' });
    res.status(201).json({ message: 'User registered successfully', userId: result.insertId, token });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      res.status(400).json({ error: 'Username or email already exists' });
    } else {
      console.error('Registration error:', err);
      res.status(500).json({ error: 'Error registering user' });
    }
  }
});

app.post('/login', async (req, res) => {
  const { login, password } = req.body;

  if (!login || !password) {
    return res.status(400).json({ error: 'Missing login or password' });
  }

  try {
    const [users] = await dbConnection.execute(
      'SELECT * FROM users WHERE username = ? OR email = ?',
      [login, login]
    );

    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid login credentials' });
    }

    const user = users[0];
    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid login credentials' });
    }

    const token = jwt.sign({ id: user.user_id }, JWT_SECRET, { expiresIn: '1h' });
    res.status(200).json({ message: 'Login successful', userId: user.user_id, token });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Error during login' });
  }
});

app.get('/user/auth', verifyToken, (req, res) => {
  res.status(200).json({ message: 'Authenticated successfully', userId: req.userId });
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});