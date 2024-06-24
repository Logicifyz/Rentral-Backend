require("dotenv").config();

const express = require("express");
const cors = require("cors");
const app = express();
const db = require("./models");
const bodyParser = require("body-parser");

app.use(cors()); // Add this line to enable CORS
app.use(bodyParser.json());

app.get("/", (req, res) => {
  res.send("Home Page");
});

const userRouter = require("./routes/user");
app.use("/user", userRouter);

// Report Routes
const reportRouter = require("./routes/report");
app.use("/report", reportRouter);

db.sequelize
  .sync({ alter: true })
  .then(() => {
    let port = process.env.APP_PORT;
    app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });
  })
  .catch((err) => {
    console.log(err);
  });
