const express = require('express');
const nodemailer = require('nodemailer');
const router = express.Router();

router.post('/send-contact-email', async (req, res) => {
    console.log('Request received at /send-contact-email');
  const { firstName, lastName, company, email, phoneNumber, message } = req.body;

  const transporter = nodemailer.createTransport({
    service: 'Gmail',
    auth: {
        user: process.env.EMAIL,
        pass: process.env.EMAIL_PASSWORD
    }
});

  const companyMailOptions = {
    from: email,
    to: 'yourcompanyemail@gmail.com',
    subject: 'New Contact Form Submission',
    text: `
      Name: ${firstName} ${lastName}
      Company: ${company}
      Email: ${email}
      Message: ${message}
    `,
  };

  const userMailOptions = {
    from: 'yourcompanyemail@gmail.com',
    to: email,
    subject: 'Thank you for contacting Rentral',
    text: `
      Dear ${firstName},

      Thank you for reaching out to Rentral. We have received your message and will get back to you shortly.

      Best regards,
      The Rentral Team
    `,
  };

  try {
    await transporter.sendMail(companyMailOptions);
    await transporter.sendMail(userMailOptions);
    res.status(200).send('Emails sent successfully');
  } catch (error) {
    console.error('Error sending email:', error);
    res.status(500).send('Error sending email');
  }
});

module.exports = router;
