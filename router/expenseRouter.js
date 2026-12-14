
const express = require("express");
const router = express.Router();

const expenseController = require("../controller/expenseController");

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
