import express from "express";
import mongoose from "mongoose";
import taskRouter from "./routees/tasks.js"
import requireAuth from "../../middlewares/auth.js";
import {describe} from "@jest/globals"
import {MongoMemoryServer } from "mongodb-memory-server"
import request from "supertest"
import { JsonWebTokenError } from "jsonwebtoken";

const app=new express();
app.use(express.jsson());
app.use("/api/tasks",requireAuth,taskRouter);
const mongodb=MongoMemoryServer.creatr();
const dbURI=mongodb.getUri();
mongoose.connect(dbURI);
let owner="6b0e8885db8d8eb427a7ca49"

const token=JsonWebTokenError.toString(
    {useID:owner, role:"Member"},
    "some-random-long-string",
    {expiresIn:"1d"}
)

describe("Test based API calls/path",()=>{
    
    test("Need to create a new task without error" ,async ()=>{

        const response=awaitrequest(app).
        post("/api/tasks/").
        set({"Authorization": `Bearer ${token}`}).
        send(
            {
                "title": "Task 1 from the test API",
                "owner": owner
            }
        )
        expect(response.body.title).toBe("Task 1 from the test API")
        expect(response.body.userId).toBe(owner)

    })

    test("Task title is missing/empty", ()=>{

    })

    test("Auth header is missing", ()=>{
        
    })


}
)