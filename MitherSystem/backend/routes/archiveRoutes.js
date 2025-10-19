import express from "express";
import upload from "../middleware/upload.js";
import Archive from "../models/Archive.js";
import path from "path";
import { fileURLToPath } from "url";

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ===== GET all archives =====
router.get("/", async (req, res) => {
  try {
    // include name, email, badgeNo, position, credentials, status, createdAt
    const archives = await Archive.find({}, "name email badgeNo position credentials status createdAt");
    res.json(archives);
  } catch (err) {
    res.status(500).json({ message: "Failed to retrieve archives", error: err.message });
  }
});

router.post(
  "/",
  upload.fields([
    { name: "barangayClearance" },
    { name: "policeClearance" },
    { name: "diClearance" },
    { name: "nbiClearance" },
    { name: "personalHistory" },
    { name: "residenceHistory" },
    { name: "maritalStatus" },
    { name: "physicalData" },
    { name: "educationData" },
    { name: "characterReference" },
    { name: "employmentHistory" },
    { name: "neighborhoodInvestigation" },
    { name: "militaryRecord" },
  ]),
  async (req, res) => {
    try {
      const { name, badgeNo, position, email } = req.body;
      if (!name) return res.status(400).json({ message: "Name is required" });

      const existingArchive = await Archive.findOne({ name });
      if (existingArchive) {
        return res.status(400).json({ message: "Archive with this name already exists" });
      }

      const folder = name.trim().replace(/\s+/g, " ");
      const makePath = (field) =>
        req.files?.[field]?.[0]
          ? `${folder}/${req.files[field][0].filename}`
          : "";

      const newArchive = new Archive({
        name,
        email: email || "",
        badgeNo,
        position,
        credentials: {
          barangayClearance: makePath("barangayClearance"),
          policeClearance: makePath("policeClearance"),
          diClearance: makePath("diClearance"),
          nbiClearance: makePath("nbiClearance"),
          personalHistory: makePath("personalHistory"),
          residenceHistory: makePath("residenceHistory"),
          maritalStatus: makePath("maritalStatus"),
          physicalData: makePath("physicalData"),
          educationData: makePath("educationData"),
          characterReference: makePath("characterReference"),
          employmentHistory: makePath("employmentHistory"),
          neighborhoodInvestigation: makePath("neighborhoodInvestigation"),
          militaryRecord: makePath("militaryRecord"),
        },
      });

      await newArchive.save();
      res.status(200).json({ message: "Archived credentials saved successfully!" });
    } catch (err) {
      console.error("❌ Archive error:", err);
      res.status(500).json({ message: "Failed to archive credentials", error: err.message });
    }
  }
);

// ===== GET single archive by name =====
router.get("/:name", async (req, res) => {
  try {
    const archive = await Archive.findOne({ name: req.params.name });
    if (!archive) return res.status(404).json({ message: "Archive not found" });

    res.json(archive);
  } catch (err) {
    res.status(500).json({ message: "Failed to retrieve archive", error: err.message });
  }
});

export default router;
