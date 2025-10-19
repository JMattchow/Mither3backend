import express from "express";
import Register from "../models/Register.js";

const router = express.Router();

// Create new registration
router.post("/", async (req, res) => {
  try {
    const registerData = req.body;
    const newRegister = new Register(registerData);
    await newRegister.save();
    res.status(201).json({ msg: "Registration successful", register: newRegister });
  } catch (err) {
    console.error("Registration error:", err);
    res.status(500).json({ msg: "Server error during registration" });
  }
});

// Get all registered users (optional)
router.get("/", async (req, res) => {
  try {
    const registers = await Register.find();
    res.status(200).json(registers);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch registrations" });
  }
});

// GET /api/register/search?name=John%20Doe&badgeNo=123456
router.get("/search", async (req, res) => {
  try {
    const { name, badgeNo } = req.query;

    if (!name || !badgeNo) {
      return res.status(400).json({ msg: "Name and badgeNo are required." });
    }

    const register = await Register.findOne({
      fullName: { $regex: new RegExp(`^${name}$`, "i") },
      badgeNo: badgeNo
    });

    if (!register) {
      return res.status(404).json({ msg: "No matching employee found." });
    }

    res.status(200).json(register);
  } catch (err) {
    console.error("Error fetching employee:", err);
    res.status(500).json({ msg: "Server error while fetching employee data." });
  }
});


export default router;
