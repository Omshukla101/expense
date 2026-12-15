
const Expense = require("../utils/expenseutil");

// CREATE EXPENSE
async function createExpense(req, res) {
    try {
        const { expenseamount, description, category } = req.body || {};

        if (
            expenseamount === undefined ||
            expenseamount === null ||
            typeof expenseamount === "boolean" ||
            String(expenseamount).trim() === "" ||
            !Number.isFinite(Number(expenseamount)) ||
            Number(expenseamount) <= 0 ||
            typeof description !== "string" ||
            !description.trim() ||
            typeof category !== "string" ||
            !category.trim()
        ) {
            return res.status(400).json({
                message: "Valid amount, description and category required"
            });
        }

        const newExpense = await Expense.create({
            expenseamount: Number(expenseamount),
            description: description.trim(),
            category: category.trim(),

            userId: req.user.id
        });

        return res.status(201).json({
            message: "Expense added successfully",
            expense: newExpense
        });

    } catch (error) {
        console.error("CREATE EXPENSE ERROR:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
}


// GET ALL EXPENSES
async function getAllExpenses(req, res) {
    try {
        const expenses = await Expense.findAll({
            where: {
                userId: req.user.id
            },
            order: [["createdAt", "DESC"]]
        });
        return res.status(200).json({
            message: "Expenses fetched successfully",
            expenses
        });

    } catch (error) {
        console.error("GET EXPENSE ERROR:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
}


// GET SINGLE EXPENSE
async function getExpenseById(req, res) {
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
            message: "Internal server error"
        });
    }
}


// UPDATE EXPENSE
async function updateExpense(req, res) {
    try {
        const { id } = req.params;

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

        const { expenseamount, description, category } = req.body || {};

        if (
            expenseamount !== undefined &&
            (expenseamount === null ||
                typeof expenseamount === "boolean" ||
                String(expenseamount).trim() === "" ||
                !Number.isFinite(Number(expenseamount)) ||
                Number(expenseamount) <= 0)
        ) {
            return res.status(400).json({
                message: "Invalid expense amount"
            });
        }

        if (description !== undefined && (typeof description !== "string" || !description.trim())) {
            return res.status(400).json({
                message: "Description cannot be empty"
            });
        }

        if (category !== undefined && (typeof category !== "string" || !category.trim())) {
            return res.status(400).json({
                message: "Category cannot be empty"
            });
        }

        await expense.update({
            ...(expenseamount !== undefined && {
                expenseamount: Number(expenseamount)
            }),
            ...(description !== undefined && {
                description: description.trim()
            }),
            ...(category !== undefined && {
                category: category.trim()
            })
        });

        return res.status(200).json({
            message: "Expense updated successfully",
            expense
        });

    } catch (error) {
        console.error("UPDATE EXPENSE ERROR:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
}


// DELETE EXPENSE
async function deleteExpense(req, res) {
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
            message: "Internal server error"
        });
    }
}


module.exports = {
    createExpense,
    getAllExpenses,
    getExpenseById,
    updateExpense,
    deleteExpense
};
