const cors = require('cors');
const express = require('express');
const path = require('path'); // Import the path module
const bodyParser = require('body-parser');
const { sequelize } = require('./models'); // Adjust the import path as necessary
const itemRoutes = require('./routes/items');
const userRouter = require('./routes/user'); // Assuming you have a userRouter file

const app = express();

app.use(cors());
app.use(bodyParser.json());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));


app.get("/", (req, res) => {
    res.send("Home Page");
});

app.use('/items', itemRoutes);
app.use('/user', userRouter);

const port = process.env.APP_PORT || 3001; // Provide a default port

sequelize.sync({ alter: true })
  .then(() => {
    app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });
  })
  .catch(err => {
    console.error('Unable to connect to the database:', err);
  });
