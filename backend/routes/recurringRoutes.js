import express from "express";
import mongoose from "mongoose";
import RecurringTransaction from "../models/RecurringTransaction.js";
import Transaction from "../models/Transaction.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

const VALID_FREQUENCIES = ["weekly", "monthly", "yearly"];
const VALID_PAYMENT_METHODS = ["Cash", "UPI", "Bank Transfer", "Card"];

const parseUtcDate = (dateStr) => {
  if (!dateStr) return null;
  const isoDay = String(dateStr).split("T")[0];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDay)) return null;
  const [y, m, d] = isoDay.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return Number.isNaN(dt.getTime()) ? null : dt;
};

const advanceUtcDate = (date, frequency) => {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth();
  const d = date.getUTCDate();

  if (frequency === "weekly") {
    return new Date(Date.UTC(y, m, d + 7));
  }
  if (frequency === "monthly") {
    const targetMonth = m + 1;
    const daysInTargetMonth = new Date(Date.UTC(y, targetMonth + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, targetMonth, Math.min(d, daysInTargetMonth)));
  }
  // yearly
  const daysInFebOrMonth = new Date(Date.UTC(y + 1, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y + 1, m, Math.min(d, daysInFebOrMonth)));
};

const getTodayEndUtc = () => {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999)
  );
};

export const processDueRecurringForUser = async (userId) => {
  const todayEnd = getTodayEndUtc();
  const dueRules = await RecurringTransaction.find({
    userId,
    isActive: true,
    nextRunDate: { $lte: todayEnd }
  });

  const generatedTransactions = [];

  for (const rule of dueRules) {
    let steps = 0;
    let cursor = new Date(rule.nextRunDate);

    while (cursor <= todayEnd && steps < 24) {
      const occKey = cursor.toISOString().split("T")[0];

      try {
        const createdTx = await Transaction.create({
          userId: rule.userId,
          title: rule.title,
          amount: rule.amount,
          type: rule.type,
          category: rule.category,
          paymentMethod: rule.paymentMethod || "UPI",
          date: cursor,
          description: rule.description || `Recurring (${rule.frequency})`,
          recurringId: rule._id,
          recurringOccurrenceDate: occKey
        });
        generatedTransactions.push(createdTx);
      } catch (err) {
        // Ignore duplicate key error (11000) to guarantee idempotency
        if (err.code !== 11000) {
          throw err;
        }
      }

      rule.lastGeneratedDate = cursor;
      cursor = advanceUtcDate(cursor, rule.frequency);
      rule.nextRunDate = cursor;
      steps += 1;
    }

    await rule.save();
  }

  return generatedTransactions;
};

// GET all recurring rules (auto-generates any due occurrences first)
router.get("/", async (req, res) => {
  try {
    const generated = await processDueRecurringForUser(req.user.userId);
    const rules = await RecurringTransaction.find({
      userId: req.user.userId
    }).sort({ isActive: -1, nextRunDate: 1 });

    res.status(200).json({
      rules,
      generatedCount: generated.length
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Explicitly process due recurring rules
router.post("/process", async (req, res) => {
  try {
    const generated = await processDueRecurringForUser(req.user.userId);
    res.status(200).json({
      generatedCount: generated.length,
      generatedTransactions: generated
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// CREATE a recurring transaction rule
router.post("/", async (req, res) => {
  try {
    const {
      title,
      amount,
      type,
      category,
      paymentMethod = "UPI",
      description = "",
      frequency,
      startDate
    } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: "Title is required" });
    }

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return res
        .status(400)
        .json({ message: "Amount must be greater than 0" });
    }

    if (!["income", "expense"].includes(type)) {
      return res.status(400).json({ message: "Invalid transaction type" });
    }

    if (!category || !String(category).trim()) {
      return res.status(400).json({ message: "Category is required" });
    }

    if (!VALID_PAYMENT_METHODS.includes(paymentMethod)) {
      return res.status(400).json({ message: "Invalid payment method" });
    }

    if (!VALID_FREQUENCIES.includes(frequency)) {
      return res.status(400).json({ message: "Invalid recurrence frequency" });
    }

    const parsedStart = parseUtcDate(startDate);
    if (!parsedStart) {
      return res.status(400).json({ message: "Valid start date is required" });
    }

    const rule = new RecurringTransaction({
      userId: req.user.userId,
      title: String(title).trim(),
      amount: parsedAmount,
      type,
      category: String(category).trim(),
      paymentMethod,
      description: String(description || "").trim(),
      frequency,
      startDate: parsedStart,
      nextRunDate: parsedStart,
      isActive: true
    });

    await rule.save();
    const generated = await processDueRecurringForUser(req.user.userId);
    const refreshedRule = await RecurringTransaction.findById(rule._id);

    res.status(201).json({
      rule: refreshedRule,
      generatedCount: generated.length
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// UPDATE a recurring rule
router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid recurring rule ID" });
    }

    const {
      title,
      amount,
      type,
      category,
      paymentMethod,
      description,
      frequency,
      nextRunDate,
      isActive
    } = req.body;

    const updates = {};

    if (title !== undefined) {
      if (!String(title).trim()) {
        return res.status(400).json({ message: "Title cannot be empty" });
      }
      updates.title = String(title).trim();
    }
    if (amount !== undefined) {
      const parsedAmount = Number(amount);
      if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
        return res
          .status(400)
          .json({ message: "Amount must be greater than 0" });
      }
      updates.amount = parsedAmount;
    }
    if (type !== undefined) {
      if (!["income", "expense"].includes(type)) {
        return res.status(400).json({ message: "Invalid transaction type" });
      }
      updates.type = type;
    }
    if (category !== undefined) {
      updates.category = String(category).trim();
    }
    if (paymentMethod !== undefined) {
      if (!VALID_PAYMENT_METHODS.includes(paymentMethod)) {
        return res.status(400).json({ message: "Invalid payment method" });
      }
      updates.paymentMethod = paymentMethod;
    }
    if (description !== undefined) {
      updates.description = String(description).trim();
    }
    if (frequency !== undefined) {
      if (!VALID_FREQUENCIES.includes(frequency)) {
        return res.status(400).json({ message: "Invalid recurrence frequency" });
      }
      updates.frequency = frequency;
    }
    if (nextRunDate !== undefined) {
      const parsedNext = parseUtcDate(nextRunDate);
      if (!parsedNext) {
        return res.status(400).json({ message: "Invalid next run date" });
      }
      updates.nextRunDate = parsedNext;
    }
    if (isActive !== undefined) {
      updates.isActive = Boolean(isActive);
    }

    const updated = await RecurringTransaction.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      updates,
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Recurring transaction not found" });
    }

    res.status(200).json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// TOGGLE active status
router.patch("/:id/toggle", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid recurring rule ID" });
    }

    const rule = await RecurringTransaction.findOne({
      _id: req.params.id,
      userId: req.user.userId
    });

    if (!rule) {
      return res.status(404).json({ message: "Recurring transaction not found" });
    }

    rule.isActive = !rule.isActive;
    await rule.save();

    res.status(200).json(rule);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE a recurring rule
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid recurring rule ID" });
    }

    const deleted = await RecurringTransaction.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId
    });

    if (!deleted) {
      return res.status(404).json({ message: "Recurring transaction not found" });
    }

    res.status(200).json({ message: "Recurring transaction deleted successfully" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

export default router;
