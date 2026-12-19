const { DataTypes } = require("sequelize");
const sequelize = require("../database/db"); /

const ForgotPasswordRequest = sequelize.define("ForgotPasswordRequests", {
  id: {
    type: DataTypes.UUID,
    primaryKey: true,
    allowNull: false,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
});

module.exports = ForgotPasswordRequest;