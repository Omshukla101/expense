
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/auth");
const paymentController = require("../controller/paymentController");

// Create Payment Order
router.post(
    "/create-order",
    authenticateToken,
    paymentController.createOrder
);

// Verify Payment
router.post(
    "/verify",
    authenticateToken,
    paymentController.verifyPayment
);

// Get Premium Status
router.get(
    "/premium-status",
    authenticateToken,
    paymentController.getPremiumStatus
);

module.exports = router;
