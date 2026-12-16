
const { DataTypes } = require("sequelize");
const db = require("../database/db");

const User = db.define("user", {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    password: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    isPremium: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
}
});

module.exports = User;
