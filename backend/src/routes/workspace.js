import { Router } from "express";
import mongoose from "mongoose";
import Task from "../models/Task.js";
import User from "../models/User.js";
import Workspace from "../models/workspace.js";
import WorkspaceUserMapping from "../models/workspaceUserMapping.js";

const router = Router();

const fail = (res, error, action) => {
  console.error(`${action} failed:`, error.message);
  return res.status(500).json({ message: `${action} failed.` });
};

const isMember = (workspaceId, userId) =>
  WorkspaceUserMapping.exists({ workspaceId, userId });

router.get("/", async (req, res) => {
  try {
    const memberships = await WorkspaceUserMapping.find({ userId: req.user.userId });
    const workspaces = await Workspace.find({
      _id: { $in: memberships.map(({ workspaceId }) => workspaceId) }
    }).sort({ createdAt: -1 });

    return res.json(workspaces.map((workspace) => ({
      ...workspace.toObject(),
      isAdmin: workspace.createdBy.toString() === req.user.userId
    })));
  } catch (error) {
    return fail(res, error, "Workspace loading");
  }
});

router.post("/add", async (req, res) => {
  const name = req.body?.content?.name;
  const workspaceName = typeof name === "string" ? name.trim() : "";
  if (!workspaceName || workspaceName.length > 80) {
    return res.status(400).json({
      message: "Workspace name is required and must be 80 characters or fewer."
    });
  }

  try {
    const userId = req.user.userId;
    const workspace = await Workspace.create({ workspaceName, createdBy: userId });
    await WorkspaceUserMapping.create({ workspaceId: workspace._id, userId });
    return res.status(201).json({ message: "Workspace created successfully.", result: workspace });
  } catch (error) {
    return fail(res, error, "Workspace creation");
  }
});

router.post("/addUser/:workspaceId", async (req, res) => {
  try {
    const workspace = await Workspace.findById(req.params.workspaceId);
    if (!workspace) return res.status(404).json({ message: "Workspace not found." });
    if (workspace.createdBy.toString() !== req.user.userId) {
      return res.status(403).json({ message: "Only the workspace admin can add members." });
    }

    const rawEmail = req.body?.email;
    const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
    if (!email) return res.status(400).json({ message: "User email is required." });

    const user = await User.findOne({ email }).select("-passwordHash");
    if (!user) return res.status(404).json({ message: "User not found." });

    await WorkspaceUserMapping.updateOne(
      { workspaceId: workspace._id, userId: user._id },
      { $setOnInsert: { workspaceId: workspace._id, userId: user._id } },
      { upsert: true }
    );
    return res.json({
      message: "User added to workspace successfully.",
      result: { id: user._id, name: user.name, email: user.email }
    });
  } catch (error) {
    return fail(res, error, "Adding workspace member");
  }
});

router.get("/:workspaceId/members", async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) return res.status(404).json({ message: "Workspace not found." });
    if (!await isMember(workspace._id, req.user.userId)) {
      return res.status(403).json({ message: "You are not a member of this workspace." });
    }

    const memberships = await WorkspaceUserMapping.find({ workspaceId: workspace._id })
      .populate("userId", "name email");
    return res.json(memberships
      .filter(({ userId }) => userId)
      .map(({ userId }) => ({ _id: userId._id, name: userId.name, email: userId.email })));
  } catch (error) {
    return fail(res, error, "Workspace members loading");
  }
});

router.get("/:workspaceId/tasks", async (req, res) => {
  try {
    const workspace = await Workspace.findById(req.params.workspaceId);
    if (!workspace) return res.status(404).json({ message: "Workspace not found." });
    if (!await isMember(workspace._id, req.user.userId)) {
      return res.status(403).json({ message: "You are not a member of this workspace." });
    }
    return res.json(await Task.find({ workspaceId: workspace._id }));
  } catch (error) {
    return fail(res, error, "Workspace tasks loading");
  }
});

router.post("/:workspaceId/tasks", async (req, res) => {
  try {
    const workspace = await Workspace.findOne({
      _id: req.params.workspaceId,
      createdBy: req.user.userId
    });
    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found or you are not its admin." });
    }

    const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
    const assignedUserId = req.body?.assignedUserId;
    if (!title || title.length > 120 || !mongoose.isValidObjectId(assignedUserId)) {
      return res.status(400).json({
        message: "A task title and workspace member assignment are required."
      });
    }
    if (!await isMember(workspace._id, assignedUserId)) {
      return res.status(400).json({ message: "The assignee must be a workspace member." });
    }

    const assignee = await User.findById(assignedUserId).select("name");
    if (!assignee) return res.status(404).json({ message: "Assignee not found." });

    const task = await Task.create({
      title,
      description: typeof req.body.description === "string" ? req.body.description.trim() : "",
      owner: assignee.name,
      assigneeId: assignee._id,
      status: "todo",
      userId: req.user.userId,
      workspaceId: workspace._id,
      taskVisibility: "public"
    });
    return res.status(201).json(task);
  } catch (error) {
    return fail(res, error, "Workspace task creation");
  }
});

router.delete("/:workspaceId/tasks/:taskId", async (req, res) => {
  try {
    const workspace = await Workspace.findOne({
      _id: req.params.workspaceId,
      createdBy: req.user.userId
    });
    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found or you are not its admin." });
    }

    const task = await Task.findOneAndDelete({
      _id: req.params.taskId,
      workspaceId: workspace._id
    });
    if (!task) return res.status(404).json({ message: "Task not found." });
    return res.json({ message: "Task deleted successfully." });
  } catch (error) {
    return fail(res, error, "Workspace task deletion");
  }
});

router.delete("/:workspaceId", async (req, res) => {
  try {
    const workspace = await Workspace.findOneAndDelete({
      _id: req.params.workspaceId,
      createdBy: req.user.userId
    });
    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found or you are not its admin." });
    }

    await Promise.all([
      WorkspaceUserMapping.deleteMany({ workspaceId: workspace._id }),
      Task.deleteMany({ workspaceId: workspace._id })
    ]);
    return res.json({ message: "Workspace deleted successfully." });
  } catch (error) {
    return fail(res, error, "Workspace deletion");
  }
});

export default router;
