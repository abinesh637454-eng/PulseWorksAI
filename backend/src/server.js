import express from "express";
import taskRouter from './routes/tasks.js'
import userRouter from "./routes/users.js";
import cors from "cors" 
import mongoose from "mongoose";
import authRouter from "./routes/auth.js";
import requireAuth from "./middleware/auth.js";
import aiRouter from "./routes/ai.js";
import aiRateLimiter from "./middleware/rateLimit.js";
import workspaceRouter from "./routes/workspace.js";
import http from "http";
import { Server } from "socket.io";
import socketHandler from "./sockets/socketHandler.js";
import socketAuth from "./sockets/socketAuth.js";
import logger from "./config/logger.js";
import morgan from "morgan";
import dns from "node:dns";
dns.setServers(["8.8.8.8", "1.1.1.1"]);


const app=express();
const server = http.createServer(app);
const io= new Server(server);

io.use(socketAuth);
socketHandler(io);

app.use(express.json());//Builtin middle to parse the JSON to JS objects to process the data 
app.use(cors())
app.use(morgan("combined",{
    stream:{
        write:(message)=>{
            logger.info(message.trim());
        }
    }
}));

app.use((req, res, next) => {
    logger.info("Request:", req.method, req.path);
    next();
});

app.use("/api/ai",requireAuth,aiRateLimiter, aiRouter);
app.use("/api/workspace",requireAuth,workspaceRouter);


app.get("/api/health",(req,res)=>{
    res.json({
        application:"PulseWorks AI",
        status:"running"
    });
});


app.use('/api/tasks',requireAuth, taskRouter);
app.use("/api/users", userRouter);
app.use("/api/auth",authRouter);


app.get("/",(req,res)=>{
    res.json({
        Name:"Arun",
    });
});



mongoose.connect(process.env.MONGO_URL).then(()=>{
    logger.info("MongoDB Connected");
    server.listen(3000, ()=>{
        logger.info(`API running at import.meta.env.VITE_API_URL`);
    });
}).catch((error)=>{
    logger.error("Could not start the application:", error);
    process.exit(1);
})
