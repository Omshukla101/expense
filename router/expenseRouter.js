
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/auth");
const expenseController = require("../controller/expenseController");

// Debug: Check controller functions BEFORE defining routes
console.log("Create:", typeof expenseController.createExpense);
console.log("Get All:", typeof expenseController.getAllExpenses);
console.log("Get Single:", typeof expenseController.getExpenseById);
console.log("Update:", typeof expenseController.updateExpense);
console.log("Delete:", typeof expenseController.deleteExpense);
console.log("Leaderboard:", typeof expenseController.getUserLeaderboard);

router.use(authenticateToken);

// CREATE
router.post("/", expenseController.createExpense);

// GET ALL
router.get("/", expenseController.getAllExpenses);

// AI SUGGEST CATEGORY & INSIGHTS - Keep before /:id
router.post("/suggest-category", expenseController.suggestCategory);
router.get("/ai-insights", expenseController.getAIInsights);

// LEADERBOARD - Keep before /:id
router.get("/leaderboard", expenseController.getUserLeaderboard);

// GET SINGLE
router.get("/:id", expenseController.getExpenseById);

// UPDATE
router.put("/:id", expenseController.updateExpense);

// DELETE
router.delete("/:id", expenseController.deleteExpense);

module.exports = router;
