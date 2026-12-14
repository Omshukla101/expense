
const { DataTypes } = require("sequelize");
const  db  = require("../database/db");

const Expense = db.define("expense", {

    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    expenseamount: {
        type: DataTypes.FLOAT,
        allowNull: false
    },

    description: {
        type: DataTypes.STRING,
        allowNull: false
    },

    category: {
        type: DataTypes.STRING,
        allowNull: false
    }

});

module.exports = Expense;
