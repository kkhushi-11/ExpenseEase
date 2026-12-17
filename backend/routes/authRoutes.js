import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

const VALID_SECTIONS = [
  "dashboard",
  "transactions",
  "budgets",
  "goals",
  "recurring",
  "analytics",
  "reports"
];

const formatSafeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  preferences: {
    defaultSection: user.preferences?.defaultSection || "dashboard",
    compactMode: Boolean(user.preferences?.compactMode),
    theme: user.preferences?.theme === "light" ? "light" : "dark"
  },
  createdAt: user.createdAt
});

// USER SIGNUP
router.post("/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    if (String(name).trim().length < 2) {
      return res.status(400).json({
        message: "Name must be at least 2 characters"
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters"
      });
    }

    const existingUser = await User.findOne({
      email: email.toLowerCase().trim()
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      name: String(name).trim(),
      email,
      password: hashedPassword
    });

    await newUser.save();

    res.status(201).json({
      message: "User registered successfully"
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// USER LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim()
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.status(200).json({
      message: "Login successful",
      token,
      user: formatSafeUser(user)
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// GET authenticated user's profile
router.get("/profile", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.status(200).json({ user: formatSafeUser(user) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// UPDATE authenticated user's profile & preferences
router.put("/profile", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const { name, preferences } = req.body;

    if (name !== undefined) {
      const trimmed = String(name).trim();
      if (trimmed.length < 2) {
        return res.status(400).json({
          message: "Name must be at least 2 characters"
        });
      }
      user.name = trimmed;
    }

    if (preferences && typeof preferences === "object") {
      if (!user.preferences) {
        user.preferences = {};
      }
      if (
        preferences.defaultSection !== undefined &&
        VALID_SECTIONS.includes(preferences.defaultSection)
      ) {
        user.preferences.defaultSection = preferences.defaultSection;
      }
      if (preferences.compactMode !== undefined) {
        user.preferences.compactMode = Boolean(preferences.compactMode);
      }
      if (
        preferences.theme !== undefined &&
        ["dark", "light"].includes(preferences.theme)
      ) {
        user.preferences.theme = preferences.theme;
      }
    }

    await user.save();

    res.status(200).json({
      message: "Profile updated successfully",
      user: formatSafeUser(user)
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// CHANGE PASSWORD securely
router.put("/change-password", authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Current password and new password are required"
      });
    }

    if (String(newPassword).length < 8) {
      return res.status(400).json({
        message: "New password must be at least 8 characters"
      });
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({
        message: "Current password is incorrect"
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.status(200).json({
      message: "Password changed successfully"
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
