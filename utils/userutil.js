const { DataTypes } = require("sequelize");
const db=require("../database/db");


const user= db.define('user',{
    id:{
        type:DataTypes.INTEGER,
        primaryKey:true,
        autoIncrement:true

    },
    name:{
        type:DataTypes.STRING,
        allowNull:false
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false
    },
    password:{
        type:DataTypes.INTEGER,
        allowNull:false
    }

});

module.exports=user;