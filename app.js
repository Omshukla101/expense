require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();

// Import routers
const userrouter = require("./router/userRouter");
const expenseRouter = require("./router/expenseRouter");
const paymentRouter = require("./router/paymentRouter");

// Import models
const User = require("./utils/userutil");
const Expense = require("./utils/expenseutil");

// Associations
User.hasMany(Expense, {
    foreignKey: "userId"
});

Expense.belongsTo(User, {
    foreignKey: "userId"
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use(express.static(path.join(__dirname, "public")));

// Routes
app.use("/", userrouter);
app.use("/api/expenses", expenseRouter);
app.use("/api/payment", paymentRouter);
module.exports = app;