import express from "express";
import Employee from "../models/Employee.js";
import upload from "../middleware/upload.js";

const router = express.Router();

// PATCH employee with credentials upload
const credFields = [
  "barangayClearance","policeClearance","diClearance","nbiClearance",
  "personalHistory","residenceHistory","maritalStatus","physicalData",
  "educationData","characterReference","employmentHistory",
  "neighborhoodInvestigation","militaryRecord"
];

// Create new employee
router.post("/", async (req, res) => {
  try {
    let { role, status, employeeData } = req.body;

    if (!employeeData) employeeData = {};
    if (!employeeData.basicInformation) employeeData.basicInformation = {};
    if (!employeeData.personalData) employeeData.personalData = {};

    // Normalize input
    employeeData.basicInformation.badgeNo = String(employeeData.basicInformation.badgeNo || req.body.badgeNumber || "").trim();
    employeeData.personalData.name = String(employeeData.personalData.name || req.body.name || "").trim();

    // Validate
    if (!employeeData.personalData.name) {
      return res.status(400).json({ error: "Name is required" });
    }

    const newEmp = new Employee({
      role: role || "employee",
      status: status || "Active",
      employeeData
    });

    await newEmp.save();
    return res.status(201).json(newEmp);

  } catch (err) {
    console.error("Error creating employee:", err);
    return res.status(500).json({ error: err.message });
  }
});

// Get all employees
router.get("/", async (req, res) => {
  try {
    const employees = await Employee.find();

    const formattedEmployees = employees.map(emp => ({
      _id: emp._id,
      name: emp.employeeData?.personalData?.name || "N/A",
      badgeNo: emp.employeeData?.basicInformation?.badgeNo || "N/A",
      status: emp.status || "Inactive",
      profileImage: emp.employeeData?.credentials?.profileImage || "",
      employeeData: emp.employeeData
    }));

    res.json(formattedEmployees);
  } catch (err) {
    console.error("Error fetching employees:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get employee by ID
router.get("/:id", async (req, res) => {
  try {
    const emp = await Employee.findById(req.params.id);
    if (!emp) return res.status(404).json({ error: "Employee not found" });

    res.json({
      _id: emp._id,
      role: emp.role,
      status: emp.status,
      createdAt: emp.createdAt,
      updatedAt: emp.updatedAt,
      employeeData: emp.employeeData || {}
    });
  } catch (err) {
    console.error("Error fetching employee:", err);
    res.status(500).json({ error: err.message });
  }
});

// PATCH update employee (basic info, personal data, credentials)
router.patch("/:id", upload.fields(credFields.map(f => ({ name: f }))), async (req, res) => {
  try {
    const employeeId = req.params.id;
    const updatedData = JSON.parse(req.body.updatedData || "{}");
    const employee = await Employee.findById(employeeId);

    if (!employee) return res.status(404).json({ error: "Employee not found" });

    // ==== Handle Basic Information ====
    if (updatedData.employeeData?.basicInformation) {
      const basicUpdates = updatedData.employeeData.basicInformation;
      Object.assign(employee.employeeData.basicInformation, basicUpdates);
    }

    // ==== Handle Personal Data ====
    if (updatedData.employeeData?.personalData) {
      const personalUpdates = updatedData.employeeData.personalData;
      Object.assign(employee.employeeData.personalData, personalUpdates);
    }

    // ==== Handle Uploaded Files (Credentials) ====
    credFields.forEach(field => {
      const file = req.files?.[field]?.[0];
      if (file) {
        employee.employeeData.credentials[field] = `/uploads/${file.filename}`;
      }
    });

    const saved = await employee.save();
    res.json(saved);
  } catch (error) {
    console.error("Error updating employee:", error);
    res.status(500).json({ error: "Server error updating employee" });
  }
});


export default router;
