import express from "express";
import mongoose from "mongoose";
import Budget from "../models/Budget.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

const ALLOWED_CATEGORIES = [
  "Overall",
  "Food",
  "Shopping",
  "Travel",
  "Bills",
  "Education",
  "Entertainment",
  "Other"
];

// GET all budgets (or filter by ?month=YYYY-MM)
router.get("/", async (req, res) => {
  try {
    const query = { userId: req.user.userId };
    if (req.query.month) {
      if (!/^\d{4}-\d{2}$/.test(req.query.month)) {
        return res
          .status(400)
          .json({ message: "Month must be in YYYY-MM format" });
      }
      query.month = req.query.month;
    }

    const budgets = await Budget.find(query).sort({ month: -1, category: 1 });
    res.status(200).json(budgets);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// CREATE a monthly or category budget
router.post("/", async (req, res) => {
  try {
    const { category, month, limit } = req.body;

    if (!category || !ALLOWED_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: "Invalid budget category" });
    }

    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
      return res
        .status(400)
        .json({ message: "Month must be in YYYY-MM format" });
    }

    const parsedLimit = Number(limit);
    if (!Number.isFinite(parsedLimit) || parsedLimit <= 0) {
      return res
        .status(400)
        .json({ message: "Budget limit must be greater than 0" });
    }

    const budget = new Budget({
      userId: req.user.userId,
      category,
      month,
      limit: parsedLimit
    });

    const saved = await budget.save();
    res.status(201).json(saved);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "A budget for this category and month already exists"
      });
    }
    res.status(400).json({ message: error.message });
  }
});

// UPDATE a budget
router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid budget ID" });
    }

    const { category, month, limit } = req.body;
    const updates = {};

    if (category !== undefined) {
      if (!ALLOWED_CATEGORIES.includes(category)) {
        return res.status(400).json({ message: "Invalid budget category" });
      }
      updates.category = category;
    }

    if (month !== undefined) {
      if (!/^\d{4}-\d{2}$/.test(month)) {
        return res
          .status(400)
          .json({ message: "Month must be in YYYY-MM format" });
      }
      updates.month = month;
    }

    if (limit !== undefined) {
      const parsedLimit = Number(limit);
      if (!Number.isFinite(parsedLimit) || parsedLimit <= 0) {
        return res
          .status(400)
          .json({ message: "Budget limit must be greater than 0" });
      }
      updates.limit = parsedLimit;
    }

    const updated = await Budget.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      updates,
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Budget not found" });
    }

    res.status(200).json(updated);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "A budget for this category and month already exists"
      });
    }
    res.status(400).json({ message: error.message });
  }
});

// DELETE a budget
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid budget ID" });
    }

    const deleted = await Budget.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId
    });

    if (!deleted) {
      return res.status(404).json({ message: "Budget not found" });
    }

    res.status(200).json({ message: "Budget deleted successfully" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

export default router;
