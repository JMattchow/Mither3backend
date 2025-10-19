import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import transporter from "../config/email.js";
import User from "../models/User.js";
import { authMiddleware, roleMiddleware } from "../middleware/auth.js";

const router = express.Router();

// ===== REGISTER (HR + Admin) =====
router.post(
  "/register",
  authMiddleware,
  roleMiddleware(["admin", "hr"]),
  async (req, res) => {
    try {
      const {
        name,
        email,
        password,
        role,
        badgeNumber,
        hrIdNumber,
        clientIdNumber,
        branch,
      } = req.body;

      if (!email || !password || !role) {
        return res.status(400).json({ msg: "Missing required fields" });
      }

      let user = await User.findOne({ email });
      if (user) return res.status(400).json({ msg: "User already exists" });

      const hashedPassword = await bcrypt.hash(password, 10);

      user = new User({
        name,
        email,
        password: hashedPassword,
        role,
        badgeNumber: role === "employee" ? badgeNumber : undefined,
        hrIdNumber: role === "hr" ? hrIdNumber : undefined,
        clientIdNumber: role === "client" ? clientIdNumber : undefined,
        branch: role === "employee" || role === "client" ? branch : undefined,
      });

      await user.save();
      res.json({ msg: "User registered successfully" });
    } catch (err) {
      console.error("Register error:", err);
      res.status(500).send("Server error");
    }
  }
);

// ===== LOGIN (Step 1: Verify password & send OTP) =====
router.post("/login", async (req, res) => {
  let { email, password, badgeNumber, hrIdNumber, clientIdNumber } = req.body;

  try {
    email = email?.trim();
    password = password?.trim();
    badgeNumber = badgeNumber?.trim();
    hrIdNumber = hrIdNumber?.trim();
    clientIdNumber = clientIdNumber?.trim();

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ msg: "Invalid Email or Password" });

    if (user.role === "employee" && user.badgeNumber?.trim() !== badgeNumber) {
      return res.status(400).json({ msg: "Invalid badge number" });
    }
    if (user.role === "hr" && user.hrIdNumber?.trim() !== hrIdNumber) {
      return res.status(400).json({ msg: "Invalid HR ID number" });
    }
    if (user.role === "client" && user.clientIdNumber?.trim() !== clientIdNumber) {
      return res.status(400).json({ msg: "Invalid Client ID number" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ msg: "Invalid credentials" });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    user.otp = otp;
    user.otpExpires = new Date(Date.now() + 5 * 60 * 1000);
    await user.save();

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: "Your Login OTP",
      text: `Your OTP code is: ${otp}. It will expire in 5 minutes.`,
    });

    res.json({ msg: "OTP sent to your email." });
  } catch (err) {
    console.error("❌ Login error:", err);
    res.status(500).json({ msg: "Server error", error: err.message });
  }
});

// ===== VERIFY OTP =====
// ===== VERIFY OTP =====
// ===== VERIFY OTP =====
router.post("/verify-otp", async (req, res) => {
  let { email, otp } = req.body;

  try {
    email = email?.trim();
    otp = otp?.trim();

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ msg: "User not found" });

    const otpExpiresTime = user.otpExpires ? new Date(user.otpExpires).getTime() : 0;

    if (!user.otp || user.otp !== otp || Date.now() > otpExpiresTime) {
      return res.status(400).json({ msg: "Invalid or expired OTP" });
    }

    // ✅ Clear OTP after successful verification
    user.otp = undefined;
    user.otpExpires = undefined;
    await user.save();

    // ✅ Determine which fields to include based on role
    const payload = {
      id: user._id,
      name: user.name,
      email: user.email, // ✅ ensure email always in token
      role: user.role,
    };

    // Add identifiers conditionally
    if (user.role === "hr") {
      payload.hrIdNumber = user.hrIdNumber || null;
    } else if (user.role === "client") {
      payload.clientIdNumber = user.clientIdNumber || null;
      payload.branch = user.branch || null;
    } else if (user.role === "employee") {
      payload.badgeNumber = user.badgeNumber || null;
      payload.branch = user.branch || null;
    }

    // ✅ Generate token
    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "1h",
    });

    // ✅ Send back filtered user data
    const responseData = {
      token,
      _id: user._id,
      name: user.name,
      email: user.email, // ✅ also include in frontend response
      role: user.role,
      msg: "Login successful",
    };

    if (user.role === "hr") {
      responseData.hrIdNumber = user.hrIdNumber || null;
    } else if (user.role === "client") {
      responseData.clientIdNumber = user.clientIdNumber || null;
      responseData.branch = user.branch || null;
    } else if (user.role === "employee") {
      responseData.badgeNumber = user.badgeNumber || null;
      responseData.branch = user.branch || null;
    }

    res.json(responseData);
  } catch (err) {
    console.error("❌ OTP verification error:", err);
    res.status(500).json({ msg: "Server error", error: err.message });
  }
});

router.get("/", authMiddleware, roleMiddleware(["admin", "hr"]), async (req, res) => {
  try {
    const users = await User.find().select("-password -otp -otpExpires");
    res.json(users);
  } catch (err) {
    console.error("❌ Failed to fetch users:", err);
    res.status(500).json({ msg: "Server error" });
  }
});


// ===== UPDATE USER =====
router.put("/:id", authMiddleware, roleMiddleware(["hr", "admin"]), async (req, res) => {
  try {
    const updatedUser = await User.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updatedUser);
  } catch (err) {
    res.status(500).send("Server error");
  }
});

// ===== DELETE USER =====
router.delete("/:id", authMiddleware, roleMiddleware(["hr", "admin"]), async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ msg: "User deleted" });
  } catch (err) {
    res.status(500).send("Server error");
  }
});

export default router;
