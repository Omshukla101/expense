
const express = require("express");
const router = express.Router();

const usercontroller = require("../controller/usercontroller");

router.post("/api/signup", usercontroller.createuser);

router.post("/api/login", usercontroller.loginUser);

module.exports = router;
