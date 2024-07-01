// server.js
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const pool = mysql.createPool({
  host: 'localhost',
  user: 'Rentral_DBADMIN',
  password: 'Rentral_DBADMIN',
  database: 'rentral',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// CREATE: Create a new review
app.post('/api/reviews', async (req, res) => {
  try {
    const { reviewer_id, reviewed_id, reviewed_type, rating, title, description } = req.body;
    const [result] = await pool.execute(
      'INSERT INTO reviews (reviewer_id, reviewed_id, reviewed_type, rating, title, description) VALUES (?, ?, ?, ?, ?, ?)',
      [reviewer_id, reviewed_id, reviewed_type, rating, title, description]
    );
    res.status(201).json({ id: result.insertId, message: 'Review created successfully' });
  } catch (error) {
    console.error('Error creating review:', error);
    res.status(500).json({ message: 'Error creating review' });
  }
});

// READ: Get all reviews for a user or product
app.get('/api/reviews/:type/:id', async (req, res) => {
  try {
    const { type, id } = req.params;
    const [rows] = await pool.execute(
      'SELECT * FROM reviews WHERE reviewed_type = ? AND reviewed_id = ? ORDER BY created_at DESC',
      [type, id]
    );
    res.json(rows);
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(500).json({ message: 'Error fetching reviews' });
  }
});

// READ: Get a single review by ID
app.get('/api/reviews/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute('SELECT * FROM reviews WHERE id = ?', [id]);
    if (rows.length === 0) {
      res.status(404).json({ message: 'Review not found' });
    } else {
      res.json(rows[0]);
    }
  } catch (error) {
    console.error('Error fetching review:', error);
    res.status(500).json({ message: 'Error fetching review' });
  }
});

// UPDATE: Update an existing review
app.put('/api/reviews/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, title, description } = req.body;
    const [result] = await pool.execute(
      'UPDATE reviews SET rating = ?, title = ?, description = ? WHERE id = ?',
      [rating, title, description, id]
    );
    if (result.affectedRows === 0) {
      res.status(404).json({ message: 'Review not found' });
    } else {
      res.json({ message: 'Review updated successfully' });
    }
  } catch (error) {
    console.error('Error updating review:', error);
    res.status(500).json({ message: 'Error updating review' });
  }
});

// DELETE: Delete a review
app.delete('/api/reviews/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await pool.execute('DELETE FROM reviews WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      res.status(404).json({ message: 'Review not found' });
    } else {
      res.json({ message: 'Review deleted successfully' });
    }
  } catch (error) {
    console.error('Error deleting review:', error);
    res.status(500).json({ message: 'Error deleting review' });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

// Create reviews table if it doesn't exist
const createReviewsTable = async () => {
  try {
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS reviews (
        id INT AUTO_INCREMENT PRIMARY KEY,
        reviewer_id INT NOT NULL,
        reviewed_id INT NOT NULL,
        reviewed_type ENUM('user', 'product') NOT NULL,
        rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
        title VARCHAR(255) NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('Reviews table created or already exists');
  } catch (error) {
    console.error('Error creating reviews table:', error);
  }
};

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);
  await createReviewsTable();
});