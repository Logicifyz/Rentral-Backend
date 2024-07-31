const { verify } = require('jsonwebtoken');
require('dotenv').config();

// Middleware function to validate JWT token
const validateToken = (req, res, next) => {
    try {
        console.log('Headers:', req.headers); // Debug log to see incoming request headers

        const authHeader = req.header("Authorization"); // Extract Authorization header
        
        if (!authHeader) {
            // If no Authorization header is present, respond with 401 Unauthorized
            return res.status(401).json({ message: 'Access Denied: No Token Provided' });
        }

        const accessToken = authHeader.split(" ")[1]; // Extract the token from the header
        
        if (!accessToken) {
            // If the token format is invalid, respond with 401 Unauthorized
            return res.status(401).json({ message: 'Access Denied: Invalid Token Format' });
        }

        const payload = verify(accessToken, process.env.JWT_SECRET); // Verify the token using the secret
        console.log("Authenticated User Payload: ", payload); // Debug log to see the decoded token payload

        req.user = payload; // Attach the decoded payload to the request object
        
        return next(); // Move to the next middleware or route handler
    } catch (err) {
        // Log the error for debugging purposes
        console.error('Token Validation Error:', err.message); // Debug log

        // Respond with 401 Unauthorized if token validation fails
        return res.status(401).json({ message: 'Invalid Token' });
    }
};

module.exports = { validateToken }; // Export the validateToken middleware function
