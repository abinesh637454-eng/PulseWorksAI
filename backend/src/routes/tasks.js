import {Router} from "express"
import Task from "../models/Task.js";
import User from "../models/User.js";
import multer from "multer";
import cloudinary from "../config/cloudinary.js";

const router=Router()
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const allowedMimeTypes = new Set([
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "text/plain",
    "text/csv",
    "application/zip"
]);
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_FILE_SIZE },
    fileFilter: (req, file, callback) => {
        if (file.mimetype.startsWith("image/") || allowedMimeTypes.has(file.mimetype)) {
            return callback(null, true);
        }
        callback(new Error("Unsupported file type."));
    }
});

const handleUpload = (req, res, next) => {
    const { cloud_name, api_key, api_secret } = cloudinary.config();
    if (!cloud_name || !api_key || !api_secret) {
        return res.status(503).json({ message: "Cloudinary is not configured on the server." });
    }

    upload.single("file")(req, res, (error) => {
        if (error instanceof multer.MulterError) {
            const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
            return res.status(status).json({
                message: error.code === "LIMIT_FILE_SIZE"
                    ? "File must be 5 MB or less."
                    : error.message
            });
        }
        if (error) {
            return res.status(400).json({ message: error.message });
        }
        next();
    });
};

const uploadToCloudinary = (file, taskId) => new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
        { folder: `pulseworks/tasks/${taskId}`, resource_type: "auto" },
        (error, result) => {
            if (error) return reject(error);
            if (!result) return reject(new Error("Cloudinary returned no upload result."));
            resolve(result);
        }
    );
    stream.end(file.buffer);
});

const initialTasks=[
    {
    id:1,
    title:"Study js",
    description:"",
    status:"todo",
    owner:"Alex"
    },{
        id:2,
        title:"Create Frontend Modules",
        description:"",
        status:"todo",
        owner:"Alex"
    }
]



router.get("/", async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);
        if (!user) {
            return res.status(401).json({ message: "Authenticated user not found." });
        }

        let result = await Task.find({ userId: user._id });
        if (!user.demoTasksSeeded) {
            if (result.length === 0) {
                await Task.insertMany(initialTasks.map(({ id, ...task }) => ({
                    ...task,
                    userId: user._id
                })));
                result = await Task.find({ userId: user._id });
            }

            user.demoTasksSeeded = true;
            await user.save();
        }

        return res.json(result);
    } catch (error) {
        console.error("Task loading failed:", error.message);
        return res.status(500).json({ message: "Unable to load tasks." });
    }
});



router.post("/",(req, res)=>{
    console.log(req.body)
    const {title, description="",status="todo",owner="Unassigned",priority="medium",dueDate=""}=req.body
    Task.insertOne({
        title: title,
        owner: owner || "Unassigned",
        status: status,
        description: description,
        priority: priority,
        dueDate: dueDate,
        userId: req.user.userId,
        workspaceId: req.body.workspaceId,
        taskVisibility: "public"
    }).then((result)=>{
        res.json(result)
    }).catch((err)=>{
        console.log(err)
        res.status(400).json({error: err})
    })
})



router.put("/:id", (req, res) => {
    Task.findByIdAndUpdate(
        req.params.id,
        { $set: req.body },
        {
            returnDocument: "after",
            runValidators: true
        }
    )
    .then((result) => {
        if (!result) {
            return res.status(404).json({ message: "Task Not Found" });
        }
        res.json({ message: "Updated successfully", updatedTask: result });
    })
    .catch((err) => {
        res.status(400).json({ error: err });
    });
});



router.get('/:id',(req,res)=>{
   Task.findById(req.params.id).then((result)=>{
    res.json(result)
   }).catch((err)=>{
    res.status(400).json({error: err})
   })
});

router.post("/:id/attachments", handleUpload, async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: "Choose a file to upload." });
    }

    let uploadedAsset;
    try {
        const task = await Task.findOne({
            _id: req.params.id,
            userId: req.user.userId
        });
        if (!task) {
            return res.status(404).json({ message: "Task not found." });
        }

        uploadedAsset = await uploadToCloudinary(req.file, task.id);
        task.attachments.push({
            name: req.file.originalname,
            url: uploadedAsset.secure_url,
            publicId: uploadedAsset.public_id,
            resourceType: uploadedAsset.resource_type,
            format: uploadedAsset.format,
            bytes: uploadedAsset.bytes
        });

        try {
            await task.save();
        } catch (error) {
            await cloudinary.uploader.destroy(uploadedAsset.public_id, {
                resource_type: uploadedAsset.resource_type
            });
            throw error;
        }

        return res.status(201).json({
            attachment: task.attachments[task.attachments.length - 1]
        });
    } catch (error) {
        console.error("Task attachment upload failed:", error.message);
        return res.status(500).json({ message: "Unable to upload attachment." });
    }
});

router.delete("/:id/attachments/:attachmentId", async (req, res) => {
    try {
        const task = await Task.findOne({
            _id: req.params.id,
            userId: req.user.userId
        });
        if (!task) {
            return res.status(404).json({ message: "Task not found." });
        }

        const attachment = task.attachments.id(req.params.attachmentId);
        if (!attachment) {
            return res.status(404).json({ message: "Attachment not found." });
        }

        const result = await cloudinary.uploader.destroy(attachment.publicId, {
            resource_type: attachment.resourceType
        });
        if (result.result !== "ok" && result.result !== "not found") {
            throw new Error(`Cloudinary deletion failed: ${result.result}`);
        }

        task.attachments.pull(attachment._id);
        await task.save();
        return res.json({ message: "Attachment deleted." });
    } catch (error) {
        console.error("Task attachment deletion failed:", error.message);
        return res.status(500).json({ message: "Unable to delete attachment." });
    }
});



router.delete("/:id", (req, res) => {
       
    Task.findByIdAndDelete(req.params.id).then((result) => {
        if(!result){
            res.status(404).json({message: "Task Not Found"})
        }
        res.json({message: "Deleted successfully", deletedTask: result});
    }).catch((err) => {
        res.status(400).json({error: err})
    })
});






export default router;