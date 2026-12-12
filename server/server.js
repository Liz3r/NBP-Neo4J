
import driver from "./Configure/ConfigureDB.js";
import app from "./app.js";
import { initDatabase } from "./Services/initService.js";

async function startServer(){
    try{
        console.log("Server starting...");
        const serverInfo = await driver.getServerInfo();
        console.log("Server info: ", serverInfo);

        await initDatabase();

        const port = process.env.LISTENING_PORT;
        app.listen(port, '0.0.0.0',() => {
            console.log("Listening on " + port);
        })
    }catch(error){
        console.error('Server startup failed:', error);
        process.exit(1);
    }
}


startServer();

process.on('SIGTERM', async () => {
    console.log("Shutting server down...");
    await driver.close();
    process.exit(0);
});
