const express = require('express');
const bodyParser = require('body-parser');
require('dotenv').config(); 

const app = express();
const db = require('./models');

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

const userRoutes = require('./routes/user');
const messageRoutes = require('./routes/message');

app.use('/api/users', userRoutes);
app.use('/api/messages', messageRoutes);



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

const userProfileRouter = require('./routes/userprofile');
app.use('/userprofile', userProfileRouter);