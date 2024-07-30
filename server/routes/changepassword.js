const express = require('express');
const router = express.Router();
const { User } = require('../models');
const { sendPasswordResetEmail } = require('../middlewares/emailservice');
const bcrypt = require('bcrypt');
const Joi = require('joi');

const changepasswordschema = Joi.object({
    newPassword: Joi.string().min(8).required().messages({
        'string.empty': 'Password is required.',
        'string.min': 'Password must be at least 8 characters long.'
    })
});


router.post('/changepassword', async (req, res) => {
    try {
        const { email, newPassword } = req.body;
        const user = await User.findOne({ where: { email } });

        await changepasswordschema.validateAsync({ newPassword }, { abortEarly: false });

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedPassword;
        await user.save();

        res.status(200).json({ message: 'Password changed successfully' });
    } catch (error) {
        console.error('Error changing password:', error);
        res.status(500).json({ message: 'Failed to change password' });
    }
});


module.exports = router;
