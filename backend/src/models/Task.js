import mongoose from "mongoose";

const taskSchema=new mongoose.Schema({
    title:{
        type: String,
        required: true,
        trim: true
    },
    owner: {
        type: String,
        required: true,
        trim: true
    },
    status: {
        type: String,
        required: true,
        enum: ["todo", "in-progress", "done"],
        default: "todo"
    },
    description: {
        type: String,
        required: false,
    },
    priority: {
        type: String,
        enum: ["low", "medium", "high"],
        default: "medium"
    },
    dueDate: {
        type: String,
        default: ""
    },
    attachments: [{
        name: {
            type: String,
            required: true
        },
        url: {
            type: String,
            required: true
        },
        publicId: {
            type: String,
            required: true
        },
        resourceType: {
            type: String,
            required: true
        },
        format: String,
        bytes: {
            type: Number,
            required: true
        },
        uploadedAt: {
            type: Date,
            default: Date.now
        }
    }],
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    assigneeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    },
    taskVisibility: {
        type: String,
        enum: ["private", "public"],
        default: "private"
    },
    workspaceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Workspace",
        required: false
    }
});
                        // model name,schema,db collection name
const Task=mongoose.model("Task",taskSchema,"tasks");

export default Task;    