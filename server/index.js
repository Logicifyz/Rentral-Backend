const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const cors = require('cors');
const jwt = require('jsonwebtoken');

const app = express();
const port = 3001;
const JWT_SECRET = 'your-secret-key';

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

    const createReviewsTable = `
      CREATE TABLE IF NOT EXISTS reviews (
        review_id INT AUTO_INCREMENT PRIMARY KEY,
        stars INT NOT NULL,
        description TEXT NOT NULL,
        product_id INT NOT NULL,
        renter_id INT NOT NULL,
        rentee_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products(product_id),
        FOREIGN KEY (renter_id) REFERENCES users(user_id),
        FOREIGN KEY (rentee_id) REFERENCES users(user_id)
      )
    `;

    const createProductsTable = `
      CREATE TABLE IF NOT EXISTS products (
        product_id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        price DECIMAL(10, 2) NOT NULL,
        stock INT NOT NULL,
        category VARCHAR(50) NOT NULL,
        renter_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (renter_id) REFERENCES users(user_id)
      )
    `;

    await dbConnection.execute(createUsersTable);
    console.log('Users table created or already exists.');

    await dbConnection.execute(createProductsTable);
    console.log('Products table created or already exists.');

    await dbConnection.execute(createReviewsTable);
    console.log('Reviews table created or already exists.');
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
  const { usernameOrEmail, password } = req.body;
  if (!usernameOrEmail || !password) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const [user] = await dbConnection.execute(
      'SELECT * FROM users WHERE username = ? OR email = ?',
      [usernameOrEmail, usernameOrEmail]
    );
    if (user.length === 0) {
      return res.status(401).json({ error: 'Invalid username or email' });
    }

    const passwordMatch = await bcrypt.compare(password, user[0].password);
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid password' });
    }

    const token = jwt.sign({ id: user[0].user_id }, JWT_SECRET, { expiresIn: '1h' });
    res.status(200).json({ message: 'User logged in successfully', userId: user[0].user_id, token });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Error logging in' });
  }
});

// Reviews endpoints
app.get('/reviews', async (req, res) => {
  const [reviews] = await dbConnection.execute('SELECT * FROM reviews');
  res.status(200).json(reviews);
});

app.get('/reviews/:id', async (req, res) => {
  const [review] = await dbConnection.execute('SELECT * FROM reviews WHERE review_id = ?', [req.params.id]);
  if (review.length === 0) {
    return res.status(404).json({ error: 'Review not found' });
  }
  res.status(200).json(review[0]);
});

app.post('/reviews', verifyToken, async (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const [result] = await dbConnection.execute(
      'INSERT INTO reviews (title, content) VALUES (?, ?)',
      [title, content]
    );
    res.status(201).json({ message: 'Review created successfully', reviewId: result.insertId });
  } catch (err) {
    console.error('Error creating review:', err);
    res.status(500).json({ error: 'Error creating review' });
  }
});

app.put('/reviews/:id', verifyToken, async (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const [result] = await dbConnection.execute(
      'UPDATE reviews SET title = ?, content = ? WHERE review_id = ?',
      [title, content, req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Review not found' });
    }
    res.status(200).json({ message: 'Review updated successfully' });
  } catch (err) {
    console.error('Error updating review:', err);
    res.status(500).json({ error: 'Error updating review' });
  }
});

app.delete('/reviews/:id', verifyToken, async (req, res) => {
  try {
    const [result] = await dbConnection.execute('DELETE FROM reviews WHERE review_id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Review not found' });
    }
    res.status(200).json({ message: 'Review deleted successfully' });
  } catch (err) {
    console.error('Error deleting review:', err);
    res.status(500).json({ error: 'Error deleting review' });
  }
});

app.get('/user/auth', verifyToken, (req, res) => {
  res.status(200).json({ message: 'Authenticated successfully', userId: req.userId });
});

const userRouter = require('./routes/user');
app.use('/user', userRouter);

const productRouter = require('./routes/product');
app.use('/product', productRouter);

const reviewRouter = require('./routes/review');
app.use('/review', reviewRouter);

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});