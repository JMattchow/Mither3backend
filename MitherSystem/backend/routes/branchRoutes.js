import express from "express";
import bcrypt from "bcryptjs";
import Branch from "../models/Branch.js";

const router = express.Router();

// ===== CREATE NEW BRANCH / CLIENT ENTRY =====
router.post("/", async (req, res) => {
  try {
    const { name, email, role, clientIdNumber, contract, credentials, guardShift, branchData } = req.body;

    if (!name || !clientIdNumber)
      return res.status(400).json({ message: "Branch name and clientIdNumber are required" });

    let hashedPassword = "";
    if (branchData?.password) {
      const salt = await bcrypt.genSalt(10);
      hashedPassword = await bcrypt.hash(branchData.password, salt);
    }

    const branch = new Branch({
      role: role || "client",
      clientIdNumber,
      contract,
      credentials: credentials || {},
      guardShift: guardShift || [],
      branchData: {
        ...branchData,
        password: hashedPassword || "",
      },
      salary: null,
      expirationDate: null // ✅ default blank
    });

    await branch.save();
    res.status(201).json(branch);
  } catch (err) {
    console.error("❌ Branch creation error:", err);
    res.status(500).json({ message: err.message });
  }
});

// ===== GET ALL BRANCHES =====
router.get("/", async (req, res) => {
  try {
    const branches = await Branch.find();
    res.json(branches);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ===== UPDATE BRANCH SALARY & EXPIRATION DATE =====
router.put("/:id", async (req, res) => {
  try {
    const { salary, expirationDate } = req.body;
    const branch = await Branch.findByIdAndUpdate(
      req.params.id,
      { salary, expirationDate },
      { new: true }
    );
    if (!branch) return res.status(404).json({ message: "Branch not found" });
    res.json(branch);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ===== DELETE BRANCH =====
router.delete("/:id", async (req, res) => {
  try {
    const branch = await Branch.findByIdAndDelete(req.params.id);
    if (!branch) return res.status(404).json({ message: "Branch not found" });
    res.json({ message: "Branch deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
