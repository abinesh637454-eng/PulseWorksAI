import { Router } from "express"
import { analyzeContent } from "../ai/gemini-test.js";
import Task from "../models/Task.js";


const router= Router()

router.post("/analyse",async(req,res)=>{
    const content=req.body.content;
    console.log("The message body is :",req.body)
    if(!content ||content.trim()===""){
        return res.status(400).json({message:"Content is required"})
    }
    const result=await analyzeContent(content);
    res.json({message: "Analyze content", result});

})

router.post("/analyse/:taskId",async(req,res)=>{
       const userId=req.user.userId;
       const taskId=req.params.taskId;
       const task =await Task.findById({_id: taskId , userId: userId});
       console.log(task);
       if(task == null){
        res.status(400).json({"reason":" Task not found "});
       }
       const description=task.description;
       const prompt=`Analyse the following task description ans provide insight: ${description}`;
         const result=await analyzeContent(prompt);
       res.json({message:"Task found",
         "description":description,
         result,
       });
    //    console.log(`user ${userId} requested analyse the task ${taskId}`)
})

router.post("/summarize/:taskId", async (req, res) => {
    try {
        const task = await Task.findOne({
            _id: req.params.taskId,
            userId: req.user.userId
        });
        if (!task) {
            return res.status(404).json({ message: "Task not found." });
        }

        const { attachmentId } = req.body;
        const contents = [];
        let summaryLabel = "Task description";

        if (attachmentId) {
            const attachment = task.attachments.id(attachmentId);
            if (!attachment) {
                return res.status(404).json({ message: "Attachment not found." });
            }

            const extension = (attachment.format || attachment.name.split(".").pop()).toLowerCase();
            const imageTypes = {
                jpg: "image/jpeg",
                jpeg: "image/jpeg",
                png: "image/png",
                gif: "image/gif",
                webp: "image/webp"
            };
            const mimeType = extension === "pdf"
                ? "application/pdf"
                : attachment.resourceType === "image"
                ? imageTypes[extension]
                : null;

            if (!mimeType && !["txt", "csv"].includes(extension)) {
                return res.status(415).json({
                    message: "AI summaries support PDF, JPG, PNG, GIF, WEBP, TXT, and CSV files."
                });
            }

            const fileResponse = await fetch(attachment.url);
            if (!fileResponse.ok) {
                return res.status(502).json({ message: "Unable to read the attached file." });
            }

            const fileData = Buffer.from(await fileResponse.arrayBuffer());
            if (fileData.length > 5 * 1024 * 1024) {
                return res.status(413).json({ message: "Attached file must be 5 MB or less." });
            }

            if (mimeType) {
                contents.push({
                    inlineData: {
                        mimeType,
                        data: fileData.toString("base64")
                    }
                });
            } else {
                contents.push({
                    text: `Attached file content:\n${fileData.toString("utf8")}`
                });
            }
            summaryLabel = attachment.name;
        } else if (task.description?.trim()) {
            contents.push({ text: `Task description:\n${task.description}` });
        } else {
            return res.status(400).json({ message: "A task description or attachment is required." });
        }

        contents.push({
            text: "Write a concise summary of the provided task content. Use plain language and do not add information that is not present."
        });

        const result = await analyzeContent(contents);
        return res.json({ result, summaryLabel });
    } catch (error) {
        console.error("Task summary failed:", error.message);
        return res.status(500).json({ message: "Unable to generate a summary." });
    }
});

export default router;