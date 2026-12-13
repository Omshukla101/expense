const app=require("./app")
const db=require("./database/db")



async  function startServer(){
    try {
        await db.authenticate();
        console.log("MySQL connected succesfully");

        await db.sync();
    app.listen(3000,()=>{
        console.log("server is running on 3000");
    })
    } catch (error) {
        console.log("failed to start server",error);
    }
}

startServer();