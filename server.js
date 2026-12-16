
require("dotenv").config();

const db = require("./database/db");

// Import Models
const User = require("./utils/userutil");
const Expense = require("./utils/expenseutil");

// Define Sequelize Associations
User.hasMany(Expense, {
    foreignKey: "userId",
    as: "expenses"
});

Expense.belongsTo(User, {
    foreignKey: "userId",
    as: "user"
});

// Import Express App
const app = require("./app");


async function startServer() {
    try {

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET missing in .env");
        }

        // Connect Database
        await db.authenticate();

        console.log("MySQL connected successfully");

        // Sync Database Models
        await db.sync();

        console.log("Database tables synced successfully");

        // Start Server
        app.listen(3000, () => {
            console.log("Server is running on port 3000");
        });

    } catch (error) {

        console.error("Failed to start server:", error);

    }
}

startServer();
