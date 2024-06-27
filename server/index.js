const express = require('express');
const mysql = require('mysql2');
const bcrypt = require('bcrypt');
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
const port = 3000;

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cors());

// MySQL connection
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'Rentral_DBADMIN',
  password: 'Rentral_DBADMIN',
  database: 'rentral'
});

connection.connect((err) => {
  if (err) {
    console.error('Error connecting to the database: ' + err.stack);
    return;
  }
  console.log('Connected to database.');
});

// Register route
app.post('/register', async (req, res) => {
  const { username, email, password } = req.body;

  // Check if user already exists
  const checkUserQuery = 'SELECT * FROM users WHERE username = ? OR email = ?';
  connection.query(checkUserQuery, [username, email], async (err, results) => {
    if (err) {
      res.status(500).json({ error: 'Error checking user existence' });
      return;
    }

    if (results.length > 0) {
      res.status(400).json({ error: 'Username or email already exists' });
      return;
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert new user
    const insertUserQuery = 'INSERT INTO users (username, email, password) VALUES (?, ?, ?)';
    connection.query(insertUserQuery, [username, email, hashedPassword], (err, result) => {
      if (err) {
        res.status(500).json({ error: 'Error registering user' });
        return;
      }
      res.status(201).json({ message: 'User registered successfully', userId: result.insertId });
    });
  });
});

// Login route
app.post('/login', (req, res) => {
  const { username, password } = req.body;

  // Find user by username
  const findUserQuery = 'SELECT * FROM users WHERE username = ?';
  connection.query(findUserQuery, [username], async (err, results) => {
    if (err) {
      res.status(500).json({ error: 'Error finding user' });
      return;
    }

    if (results.length === 0) {
      res.status(401).json({ error: 'Invalid username or password' });
      return;
    }

    const user = results[0];

    // Compare passwords
    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      res.status(401).json({ error: 'Invalid username or password' });
      return;
    }

    // Password is correct, send success response
    res.status(200).json({ message: 'Login successful', userId: user.user_id });
  });
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});