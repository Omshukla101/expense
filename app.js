
const express = require("express");
const path = require("path");

const app = express();

const userrouter = require("./router/userRouter");
const expenseRouter = require("./router/expenseRouter");
const User = require("./utils/userutil");
const Expense = require("./utils/expenseutil");
User.hasMany(Expense);
Expense.belongsTo(User);
// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use(express.static(path.join(__dirname, "public")));

// Routes
app.use("/", userrouter);
app.use("/api/expenses", expenseRouter);

module.exports = app;
