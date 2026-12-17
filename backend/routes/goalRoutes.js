import express from "express";
import mongoose from "mongoose";
import Goal from "../models/Goal.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

// GET all savings goals for authenticated user
router.get("/", async (req, res) => {
  try {
    const goals = await Goal.find({ userId: req.user.userId }).sort({
      deadline: 1,
      createdAt: -1
    });
    res.status(200).json(goals);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// CREATE a savings goal
router.post("/", async (req, res) => {
  try {
    const { name, targetAmount, currentAmount = 0, deadline } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: "Goal name is required" });
    }

    const parsedTarget = Number(targetAmount);
    const parsedCurrent = Number(currentAmount);

    if (!Number.isFinite(parsedTarget) || parsedTarget <= 0) {
      return res
        .status(400)
        .json({ message: "Target amount must be greater than 0" });
    }

    if (!Number.isFinite(parsedCurrent) || parsedCurrent < 0) {
      return res
        .status(400)
        .json({ message: "Current saved amount cannot be negative" });
    }

    const parsedDeadline = new Date(deadline);
    if (!deadline || Number.isNaN(parsedDeadline.getTime())) {
      return res.status(400).json({ message: "A valid deadline date is required" });
    }

    const goal = new Goal({
      userId: req.user.userId,
      name: String(name).trim(),
      targetAmount: parsedTarget,
      currentAmount: parsedCurrent,
      deadline: parsedDeadline
    });

    const savedGoal = await goal.save();
    res.status(201).json(savedGoal);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// UPDATE a savings goal
router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid goal ID" });
    }

    const { name, targetAmount, currentAmount, deadline } = req.body;
    const updates = {};

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({ message: "Goal name cannot be empty" });
      }
      updates.name = String(name).trim();
    }

    if (targetAmount !== undefined) {
      const parsedTarget = Number(targetAmount);
      if (!Number.isFinite(parsedTarget) || parsedTarget <= 0) {
        return res
          .status(400)
          .json({ message: "Target amount must be greater than 0" });
      }
      updates.targetAmount = parsedTarget;
    }

    if (currentAmount !== undefined) {
      const parsedCurrent = Number(currentAmount);
      if (!Number.isFinite(parsedCurrent) || parsedCurrent < 0) {
        return res
          .status(400)
          .json({ message: "Current saved amount cannot be negative" });
      }
      updates.currentAmount = parsedCurrent;
    }

    if (deadline !== undefined) {
      const parsedDeadline = new Date(deadline);
      if (!deadline || Number.isNaN(parsedDeadline.getTime())) {
        return res.status(400).json({ message: "A valid deadline date is required" });
      }
      updates.deadline = parsedDeadline;
    }

    const updatedGoal = await Goal.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      updates,
      { new: true, runValidators: true }
    );

    if (!updatedGoal) {
      return res.status(404).json({ message: "Savings goal not found" });
    }

    res.status(200).json(updatedGoal);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ADD FUNDS to a savings goal
router.patch("/:id/contribute", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid goal ID" });
    }

    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return res
        .status(400)
        .json({ message: "Contribution amount must be greater than 0" });
    }

    const updatedGoal = await Goal.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { $inc: { currentAmount: amount } },
      { new: true, runValidators: true }
    );

    if (!updatedGoal) {
      return res.status(404).json({ message: "Savings goal not found" });
    }

    res.status(200).json(updatedGoal);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE a savings goal
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid goal ID" });
    }

    const deletedGoal = await Goal.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId
    });

    if (!deletedGoal) {
      return res.status(404).json({ message: "Savings goal not found" });
    }

    res.status(200).json({ message: "Savings goal deleted successfully" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

export default router;
