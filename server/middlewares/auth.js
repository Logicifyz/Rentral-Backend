const { verify } = require('jsonwebtoken');
require('dotenv').config();

// Middleware function to validate JWT token
const validateToken = (req, res, next) => {
    try {
        const accessToken = req.header("Authorization").split(" ")[1];
        if (!accessToken) {
            // If the token format is invalid, respond with 401 Unauthorized
            return res.status(401).json({ message: 'Access Denied: Invalid Token Format' });
        }
        const payload = verify(accessToken, process.env.JWT_SECRET);
        req.user = payload;
        return next();
    }
    catch (err) {
        return res.json({ message: err.message });
    }
};

module.exports = { validateToken }; // Export the validateToken middleware function
