
const sequelize = require("../database/db");

const Expense = require("../utils/expenseutil");
const User = require("../utils/userutil");


// ================= CREATE EXPENSE =================

exports.createExpense = async (req, res) => {
    try {
        const { expenseamount, description, category } = req.body;

        if (!req.user?.id) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const amount = Number(expenseamount);

        if (
            !Number.isFinite(amount) ||
            amount <= 0 ||
            typeof description !== "string" ||
            !description.trim() ||
            typeof category !== "string" ||
            !category.trim()
        ) {
            return res.status(400).json({
                message: "Please enter valid expense details"
            });
        }

        const expense = await Expense.create({
            expenseamount: amount,
            description: description.trim(),
            category: category.trim(),
            userId: req.user.id
        });

        return res.status(201).json({
            message: "Expense added successfully",
            expense
        });

    } catch (error) {
        console.error("CREATE EXPENSE ERROR:", error);

        return res.status(500).json({
            message: "Failed to create expense"
        });
    }
};


// ================= GET ALL EXPENSES =================

exports.getAllExpenses = async (req, res) => {
    try {
        const expenses = await Expense.findAll({
            where: {
                userId: req.user.id
            },
            order: [
                ["createdAt", "DESC"]
            ]
        });

        return res.status(200).json({
            message: "Expenses fetched successfully",
            expenses
        });

    } catch (error) {
        console.error("GET EXPENSES ERROR:", error);

        return res.status(500).json({
            message: "Failed to fetch expenses"
        });
    }
};


// ================= GET SINGLE EXPENSE =================

exports.getExpenseById = async (req, res) => {
    try {
        const expense = await Expense.findOne({
            where: {
                id: req.params.id,
                userId: req.user.id
            }
        });

        if (!expense) {
            return res.status(404).json({
                message: "Expense not found"
            });
        }

        return res.status(200).json({
            expense
        });

    } catch (error) {
        console.error("GET SINGLE EXPENSE ERROR:", error);

        return res.status(500).json({
            message: "Failed to fetch expense"
        });
    }
};


// ================= UPDATE EXPENSE =================

exports.updateExpense = async (req, res) => {
    try {
        const expense = await Expense.findOne({
            where: {
                id: req.params.id,
                userId: req.user.id
            }
        });

        if (!expense) {
            return res.status(404).json({
                message: "Expense not found"
            });
        }

        const {
            expenseamount,
            description,
            category
        } = req.body;

        const updates = {};

        if (expenseamount !== undefined) {
            const amount = Number(expenseamount);

            if (!Number.isFinite(amount) || amount <= 0) {
                return res.status(400).json({
                    message: "Invalid expense amount"
                });
            }

            updates.expenseamount = amount;
        }

        if (description !== undefined) {
            if (
                typeof description !== "string" ||
                !description.trim()
            ) {
                return res.status(400).json({
                    message: "Invalid description"
                });
            }

            updates.description = description.trim();
        }

        if (category !== undefined) {
            if (
                typeof category !== "string" ||
                !category.trim()
            ) {
                return res.status(400).json({
                    message: "Invalid category"
                });
            }

            updates.category = category.trim();
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "No valid fields provided"
            });
        }

        await expense.update(updates);

        return res.status(200).json({
            message: "Expense updated successfully",
            expense
        });

    } catch (error) {
        console.error("UPDATE EXPENSE ERROR:", error);

        return res.status(500).json({
            message: "Failed to update expense"
        });
    }
};


// ================= DELETE EXPENSE =================

exports.deleteExpense = async (req, res) => {
    try {
        const expense = await Expense.findOne({
            where: {
                id: req.params.id,
                userId: req.user.id
            }
        });

        if (!expense) {
            return res.status(404).json({
                message: "Expense not found"
            });
        }

        await expense.destroy();

        return res.status(200).json({
            message: "Expense deleted successfully"
        });

    } catch (error) {
        console.error("DELETE EXPENSE ERROR:", error);

        return res.status(500).json({
            message: "Failed to delete expense"
        });
    }
};


// ================= USER LEADERBOARD =================

exports.getUserLeaderboard = async (req, res) => {
    try {

        const leaderboard = await User.findAll({

            attributes: [
                "id",
                "name",

                [
                    sequelize.fn(
                        "COALESCE",
                        sequelize.fn(
                            "SUM",
                            sequelize.col("expenses.expenseamount")
                        ),
                        0
                    ),
                    "totalExpense"
                ]
            ],

            include: [
                {
                    model: Expense,
                    as: "expenses",
                    attributes: [],
                    required: false
                }
            ],

            group: [
                "user.id",
                "user.name"
            ],

            order: [
                [sequelize.literal("totalExpense"), "DESC"],
                ["id", "ASC"]
            ],

            raw: true

        });

        // Assign ranking
        const rankedLeaderboard = leaderboard.map(
            (user, index) => ({
                userId: user.id,
                name: user.name,
                totalExpense: Number(user.totalExpense) || 0,
                rank: index + 1
            })
        );

        return res.status(200).json({
            success: true,
            message: "Leaderboard fetched successfully",
            leaderboard: rankedLeaderboard
        });

    } catch (error) {
        console.error("LEADERBOARD ERROR:", error);

        return res.status(500).json({
            message: "Failed to fetch leaderboard"
        });
    }
};
