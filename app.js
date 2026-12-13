
const express = require("express");
const app = express();
const path = require("path");

const userrouter = require("./router/userRouter");

// Middleware: JSON data parse karna
app.use(express.json());

// Form data parse karna
app.use(express.urlencoded({ extended: true }));

// Static files
app.use(express.static(path.join(__dirname, "public")));

// Routes
app.use("/", userrouter);

module.exports = app;
