const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/auth");
const expenseController = require("../controller/expenseController");

// Apply authentication to all routes
router.use(authenticateToken);

// CREATE
router.post("/", expenseController.createExpense);

// GET ALL
router.get("/", expenseController.getAllExpenses);

// GET SINGLE
router.get("/:id", expenseController.getExpenseById);

// UPDATE
router.put("/:id", expenseController.updateExpense);

// DELETE
router.delete("/:id", expenseController.deleteExpense);

module.exports = router;