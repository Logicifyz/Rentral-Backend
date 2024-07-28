const { verify } = require('jsonwebtoken');
require('dotenv').config();

JWT_SECRET = process.env.JWT_SECRET;
const validateToken = (req, res, next) => {
    try {
        console.log(req.headers);
        const accessToken = req.header("Authorization").split(" ")[1];
        if (!accessToken) {
            return res.sendStatus(401);
        }
        const payload = verify(accessToken, process.env.JWT_SECRET);
        console.log("oldToken: ", accessToken);
        req.user = payload;
        return next();
    }
    catch (err) {
        return res.json({ message: err.message })   ;
    }
}
module.exports = { validateToken };