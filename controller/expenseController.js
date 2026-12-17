
const { GoogleGenAI } = require("@google/genai");
const sequelize = require("../database/db");

const Expense = require("../utils/expenseutil");
const User = require("../utils/userutil");

const ai = new GoogleGenAI({});
const AI_MODEL = process.env.GEMINI_MODEL || "gemini-4-hydrogen";
const ALLOWED_CATEGORIES = [
    "Food",
    "Fuel",
    "Electricity",
    "Movie",
    "Travel",
    "Groceries",
    "Shopping",
    "Health",
    "Bills",
    "Other"
];

async function getAICategory(description) {
    try {
        const interaction = await ai.interactions.create({
            model: AI_MODEL,
            input: `Categorize this expense description into exactly one category from [${ALLOWED_CATEGORIES.join(", ")}]. Reply with only the single category word.\nDescription: "${description}"`
        });

        const raw = (interaction.output_text || "").trim().toLowerCase();
        const match = ALLOWED_CATEGORIES.find((c) => raw.includes(c.toLowerCase()));
        return match || "Other";
    } catch (error) {
        console.error("GEMINI CATEGORY ERROR:", error.message);
        return "Other";
    }
}


// ================= AI SUGGEST CATEGORY =================

exports.suggestCategory = async (req, res) => {
    try {
        const { description } = req.body || {};

        if (typeof description !== "string" || !description.trim()) {
            return res.status(400).json({
                message: "Description is required"
            });
        }

        const category = await getAICategory(description.trim());

        return res.status(200).json({ category });
    } catch (error) {
        console.error("SUGGEST CATEGORY ERROR:", error);
        return res.status(500).json({
            message: "Failed to suggest category"
        });
    }
};


// ================= AI SPENDING INSIGHTS =================

exports.getAIInsights = async (req, res) => {
    try {
        const expenses = await Expense.findAll({
            where: { userId: req.user.id },
            order: [["createdAt", "DESC"]]
        });

        if (expenses.length === 0) {
            return res.status(200).json({
                insight: "Add a few expenses first so AI can analyze your spending and give tips."
            });
        }

        const listText = expenses
            .slice(0, 30)
            .map((e) => `₹${e.expenseamount} - ${e.description} (${e.category})`)
            .join("\n");

        const interaction = await ai.interactions.create({
            model: AI_MODEL,
            input: `You are a helpful personal finance assistant. Based on these expenses in INR (₹), give a short 2-3 sentence spending summary and one practical saving tip:\n${listText}`
        });

        return res.status(200).json({
            insight: (interaction.output_text || "").trim()
        });
    } catch (error) {
        console.error("AI INSIGHTS ERROR:", error);
        return res.status(500).json({
            message: "Failed to generate AI insights"
        });
    }
};


// ================= CREATE EXPENSE =================

exports.createExpense = async (req, res) => {
    try {
        const { expenseamount, description, category } = req.body || {};

        if (!req.user?.id) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const amount = Number(expenseamount);

        if (
            expenseamount === undefined ||
            expenseamount === null ||
            typeof expenseamount === "boolean" ||
            String(expenseamount).trim() === "" ||
            !Number.isFinite(amount) ||
            amount <= 0 ||
            typeof description !== "string" ||
            !description.trim()
        ) {
            return res.status(400).json({
                message: "Please enter valid expense details"
            });
        }

        if (category !== undefined && typeof category !== "string") {
            return res.status(400).json({
                message: "Invalid category"
            });
        }

        const rawCategory = typeof category === "string" ? category.trim() : "";
        const isAuto = !rawCategory || rawCategory.toLowerCase() === "auto";
        const finalCategory = isAuto ? await getAICategory(description.trim()) : rawCategory;

        const expense = await Expense.create({
            expenseamount: amount,
            description: description.trim(),
            category: finalCategory,
            userId: req.user.id
        });

        return res.status(201).json({
            message: isAuto
                ? `Expense added with AI category: ${finalCategory}`
                : "Expense added successfully",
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
