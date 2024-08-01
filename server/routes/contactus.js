const express = require('express');
const router = express.Router();
const { ContactUs, User } = require('../models');
const { sendReportSubmissionEmail } = require('../utils/emailService');

// POST route to handle contact form submission
router.post('/submit', async (req, res) => {
  try {
    const { userID, email, name, category, feedback } = req.body;

    // Validate input
    if (!userID || !email || !name || !feedback) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    // Create new contact form entry
    const newContactForm = await ContactUs.create({
      userID,
      Email_Address: email,
      Name: name,
      Category: category || 'General',
      Feedback: feedback
    });

    // Fetch user details
    const user = await User.findByPk(userID);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Send confirmation email
    await sendReportSubmissionEmail(user, { reportId: newContactForm.formID });

    res.status(201).json({
      message: 'Contact form submitted successfully',
      formID: newContactForm.formID
    });

  } catch (error) {
    console.error('Error submitting contact form:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// GET route to retrieve all contact form submissions (for admin purposes)
router.get('/all', async (req, res) => {
  try {
    const allForms = await ContactUs.findAll({
      include: [{
        model: User,
        as: 'user',
        attributes: ['username', 'email']
      }]
    });

    res.status(200).json(allForms);

  } catch (error) {
    console.error('Error retrieving contact forms:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router;