require('dotenv').config();

const express = require('express');
const app = express();
const db = require('./models');
const bodyParser = require('body-parser');
app.use(bodyParser.json());



app.get("/", (req, res) => {
    res.send("Home Page");
});

db.sequelize.sync({ alter: true })
    .then(() => {
        let port = process.env.APP_PORT;
        app.listen(port, () => {
            console.log(`Sever running on http://localhost:${port}`);
        });
    })
    .catch((err) => {
        console.log(err);
    })

const userRouter = require('./routes/user');
app.use('/user', userRouter);

const reviewRouter = require('./routes/review');
app.use('/review', reviewRouter);