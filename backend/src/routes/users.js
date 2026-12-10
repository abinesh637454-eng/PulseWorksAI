import { Router } from "express";
import bcrypt from "bcrypt";
import User from "../models/User.js";

const router = Router();

const formatUser = (user) => ({
  id: user._id,
  username: user.name,
  email: user.email,
});

router.get("/", (req, res) => {
  User.find()
    .select("-passwordHash")
    .then((users) => res.json(users.map(formatUser)))
    .catch((error) => res.status(500).json({ message: error.message }));
});

router.get("/:id", (req, res) => {
  User.findById(req.params.id)
    .select("-passwordHash")
    .then((user) => {
      if (!user) return res.status(404).json({ message: "User not found" });
      res.json(formatUser(user));
    })
    .catch((error) =>
      res.status(400).json({ message: "Invalid user ID", error: error.message })
    );
});

router.post("/", async (req, res) => {
  const name = req.body.name || req.body.username;
  const { email, password } = req.body;

  if (!name || !email) {
    return res.status(400).json({ message: "Name and email are required" });
  }

  try {
    const passwordHash = await bcrypt.hash(password || "12345678", 10);
    await User.create({ name, email, passwordHash });
    const users = await User.find().select("-passwordHash");
    res.status(201).json(users.map(formatUser));
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Email already exists" });
    }
    res.status(400).json({ message: error.message });
  }
});

router.put("/:id", (req, res) => {
  const name = req.body.name || req.body.username;

  User.findByIdAndUpdate(
    req.params.id,
    { $set: { name, email: req.body.email } },
    { returnDocument: "after", runValidators: true }
  )
    .select("-passwordHash")
    .then((user) => {
      if (!user) return res.status(404).json({ message: "User not found" });
      res.json({
        message: "User updated successfully",
        Updateduser: formatUser(user),
      });
    })
    .catch((error) => {
      if (error.code === 11000) {
        return res.status(409).json({ message: "Email already exists" });
      }
      res.status(400).json({ message: error.message });
    });
});

router.delete("/:id", (req, res) => {
  User.findByIdAndDelete(req.params.id)
    .then(async (user) => {
      if (!user) return res.status(404).json({ message: "User not found" });
      const users = await User.find().select("-passwordHash");
      res.json({
        message: "User deleted successfully",
        users: users.map(formatUser),
      });
    })
    .catch((error) => res.status(400).json({ message: error.message }));
});

export default router;
