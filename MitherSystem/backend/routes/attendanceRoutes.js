// routes/attendanceRoutes.js
import express from "express";
import Attendance from "../models/Attendance.js";
import Employee from "../models/Employee.js";
import upload from "../middleware/upload.js";
import jwt from "jsonwebtoken";
import cron from "node-cron";

const router = express.Router();

// ===== Middleware: Verify Token =====
function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token)
    return res.status(401).json({ message: "Access denied. No token provided." });

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: "Invalid token." });
    req.user = user;
    next();
  });
}

// ===== POST /checkin =====
router.post(
  "/checkin",
  authenticateToken,
  upload.single("checkinImage"),
  async (req, res) => {
    try {
      const employeeName = req.user.name || "Unknown Employee";
      if (!req.file)
        return res.status(400).json({ message: "Check-in image is required." });

      const now = new Date();

      // Prevent multiple check-ins on same day
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayEnd = new Date();
      todayEnd.setHours(23, 59, 59, 999);

      const existingCheckin = await Attendance.findOne({
        employeeName,
        checkinTime: { $gte: todayStart, $lte: todayEnd },
      });

      if (existingCheckin && !existingCheckin.checkoutTime) {
        return res.status(400).json({
          message: "Already checked in today. Please check out first.",
        });
      }

      // Find employee
      const employee = await Employee.findOne({
        "employeeData.personalData.name": employeeName,
      });

      const empShift =
        employee?.employeeData?.basicInformation?.shift || "Day Shift";

      // Shift start time (for status calculation)
      const shiftStart = new Date();
      if (empShift && empShift.toLowerCase().includes("night")) shiftStart.setHours(20, 0, 0, 0);
      else shiftStart.setHours(8, 0, 0, 0);

      // Determine status
      const diffMinutes = (now - shiftStart) / 60000;
      let status = "On-Time";
      if (diffMinutes > 15) status = "Late";
      else if (diffMinutes < -5) status = "Early Time-In";

      const checkinImageUrl = req.file ? `/uploads/attendance/${req.file.filename}` : null;

      // Save both employeeId and employeeName
      const record = new Attendance({
        employeeId: employee?._id || null,
        employeeName,
        checkinTime: now,
        checkinImageUrl,
        shift: empShift,
        status,
      });

      await record.save();

      res.status(201).json({
        message: "Check-in successful",
        record,
      });
    } catch (err) {
      console.error("❌ Check-in error:", err);
      res.status(500).json({
        message: "Failed to check-in",
        error: err.message,
      });
    }
  }
);

// ===== POST /checkout =====
router.post("/checkout", authenticateToken, async (req, res) => {
  try {
    const employeeName = req.user.name || "Unknown Employee";

    const record = await Attendance.findOne({
      employeeName,
      checkoutTime: null,
    }).sort({ createdAt: -1 });

    if (!record) {
      return res.status(404).json({
        message: "No active check-in found for this employee.",
      });
    }

    record.checkoutTime = new Date();
    await record.save();

    res.json({
      message: "Check-out successful",
      record,
    });
  } catch (err) {
    console.error("❌ Check-out error:", err);
    res.status(500).json({ message: "Failed to check-out", error: err.message });
  }
});

// ===== GET /attendance (Employee view) =====
router.get("/attendance", authenticateToken, async (req, res) => {
  try {
    const employeeName = req.user.name;
    const records = await Attendance.find({
      $or: [{ employeeName }, { employeeId: req.user.id }],
    }).sort({ createdAt: -1 });
    res.json(records);
  } catch (err) {
    console.error("❌ Fetch attendance error:", err);
    res.status(500).json({
      message: "Failed to fetch attendance",
      error: err.message,
    });
  }
});

// ===== GET /attendance/all (HR/Admin view) =====
router.get("/attendance/all", async (req, res) => {
  try {
    const records = await Attendance.find().sort({ createdAt: -1 });
    res.json(records);
  } catch (err) {
    console.error("❌ Fetch all attendance error:", err);
    res.status(500).json({
      message: "Failed to fetch all attendance",
      error: err.message,
    });
  }
});

// ===== Weekly Attendance =====
// route: GET /attendance/:employeeId/:employeeName/weekly
router.get("/attendance/:employeeId/:employeeName/weekly", async (req, res) => {
  try {
    const { employeeId } = req.params;
    // decode name in case it was encoded in URL
    const employeeName = decodeURIComponent(req.params.employeeName || "");

    const now = new Date();
    // compute Monday as start of week
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - ((now.getDay() + 6) % 7)); // Monday
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    console.log("📅 Weekly range:", startOfWeek.toISOString(), "→", endOfWeek.toISOString());

    const records = await Attendance.find({
      $or: [{ employeeId }, { employeeName }],
      checkinTime: { $gte: startOfWeek, $lte: endOfWeek },
    }).sort({ checkinTime: 1 });

    res.json(records);
  } catch (err) {
    console.error("❌ Weekly attendance fetch error:", err);
    res.status(500).json({ message: "Failed to fetch weekly attendance" });
  }
});

// ===== Monthly Summary =====
// route: GET /attendance/:employeeId/:employeeName/monthly-summary
// returns { summary, records }
router.get("/attendance/:employeeId/:employeeName/monthly-summary", async (req, res) => {
  try {
    const { employeeId } = req.params;
    const employeeName = decodeURIComponent(req.params.employeeName || "");

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    console.log("📊 Monthly range:", startOfMonth.toISOString(), "→", endOfMonth.toISOString());

    const records = await Attendance.find({
      $or: [{ employeeId }, { employeeName }],
      checkinTime: { $gte: startOfMonth, $lte: endOfMonth },
    }).sort({ checkinTime: 1 });

    const summary = { OnTime: 0, Late: 0, Absent: 0 };
    records.forEach((r) => {
      if (!r.status) return;
      const s = r.status.toLowerCase();
      if (s.includes("late")) summary.Late++;
      else if (s.includes("absent")) summary.Absent++;
      else summary.OnTime++; // On-Time, Early Time-In, etc. treated as present
    });

    res.json({ summary, records });
  } catch (err) {
    console.error("❌ Monthly summary fetch error:", err);
    res.status(500).json({ message: "Failed to fetch monthly summary" });
  }
});

// ===== Daily Auto-Marking (Runs at 3:00 AM) =====
cron.schedule("0 3 * * *", async () => {
  try {
    console.log("🕒 Running daily absence check (3:00 AM)...");

    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(now);
    todayEnd.setHours(23, 59, 59, 999);

    const employees = await Employee.find({
      "employeeData.employmentData.status": { $ne: "Resigned" },
    });

    for (const emp of employees) {
      const empName = emp.employeeData?.personalData?.name;
      const empShift = emp.employeeData?.basicInformation?.shift || "Day Shift";
      if (!empName) continue;

      const hasCheckin = await Attendance.exists({
        $or: [{ employeeId: emp._id }, { employeeName: empName }],
        checkinTime: { $gte: todayStart, $lte: todayEnd },
      });

      if (!hasCheckin) {
        const absentRecord = new Attendance({
          employeeId: emp._id,
          employeeName: empName,
          checkinTime: todayStart,
          checkoutTime: todayEnd,
          shift: empShift,
          status: "Absent",
          checkinImageUrl: null, // explicitly null for absent
        });

        await absentRecord.save();
        console.log(`❌ Marked Absent: ${empName}`);
      }
    }

    console.log("✅ Daily absence marking completed.");
  } catch (err) {
    console.error("❌ Error running absence cron job:", err);
  }
});

export default router;
