const { verify } = require("jsonwebtoken");
require("dotenv").config();
const { decode } = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET;

const validateToken = (req, res, next) => {
  try {
    const accessToken = req.header("Authorization")?.split(" ")[1];
    if (!accessToken) {
      return res.sendStatus(401);
    }

    // Decode the token without verifying
    const decodedToken = decode(accessToken);
    console.log("Decoded Token:", decodedToken);
    // Verify the token
    const payload = verify(accessToken, JWT_SECRET);

    // Attach payload to the request
    req.user = payload;

    return next();
  } catch (err) {
    console.error("Token validation error:", err.message);
    return res.status(401).json({ message: err.message });
  }
};

module.exports = { validateToken };
