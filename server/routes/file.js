const express = require('express');
const multer = require('multer');
const path = require('path');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Configure Multer for file storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

// Handle review submission with optional image upload
app.post('/api/reviews', upload.single('image'), (req, res) => {
  try {
    const { reviewer_id, reviewed_id, reviewed_type, rating, title, description } = req.body;
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    // Here you would typically save the review data to your database
    // For this example, we'll just send back a success response

    res.status(201).json({
      message: 'Review submitted successfully',
      review: {
        reviewer_id,
        reviewed_id,
        reviewed_type,
        rating,
        title,
        description,
        image_url: imageUrl
      }
    });
  } catch (error) {
    console.error('Error submitting review:', error);
    res.status(500).json({ message: 'Error submitting review' });
  }
});

// Serve uploaded files
app.use('/uploads', express.static('uploads'));

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});