
const { Sequelize } = require("sequelize");

const db = new Sequelize("expense", "root", "8977", {
    host: "localhost",
    dialect: "mysql",

    dialectOptions: {
        allowPublicKeyRetrieval: true
    }
});

module.exports = db;
