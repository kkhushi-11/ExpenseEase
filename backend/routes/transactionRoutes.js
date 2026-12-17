import express from "express";
import mongoose from "mongoose";
import Transaction from "../models/Transaction.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

const VALID_TYPES = ["income", "expense"];
const VALID_PAYMENT_METHODS = ["Cash", "UPI", "Bank Transfer", "Card"];

// Protect all transaction routes
router.use(authMiddleware);

// GET all transactions of logged-in user (supports optional filters)
router.get("/", async (req, res) => {
  try {
    const query = { userId: req.user.userId };

    if (req.query.type && VALID_TYPES.includes(req.query.type)) {
      query.type = req.query.type;
    }
    if (req.query.category && req.query.category !== "All") {
      query.category = req.query.category;
    }
    if (
      req.query.paymentMethod &&
      VALID_PAYMENT_METHODS.includes(req.query.paymentMethod)
    ) {
      query.paymentMethod = req.query.paymentMethod;
    }

    const transactions = await Transaction.find(query).sort({
      date: -1,
      createdAt: -1
    });

    res.status(200).json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ADD a transaction
router.post("/", async (req, res) => {
  try {
    const {
      title,
      amount,
      type,
      category,
      paymentMethod = "UPI",
      date,
      description = ""
    } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: "Transaction title is required" });
    }

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return res
        .status(400)
        .json({ message: "Amount must be greater than 0" });
    }

    if (!VALID_TYPES.includes(type)) {
      return res.status(400).json({ message: "Invalid transaction type" });
    }

    if (!category || !String(category).trim()) {
      return res.status(400).json({ message: "Category is required" });
    }

    if (!VALID_PAYMENT_METHODS.includes(paymentMethod)) {
      return res.status(400).json({ message: "Invalid payment method" });
    }

    const transaction = new Transaction({
      userId: req.user.userId,
      title: String(title).trim(),
      amount: parsedAmount,
      type,
      category: String(category).trim(),
      paymentMethod,
      date: date || new Date(),
      description: String(description || "").trim()
    });

    const savedTransaction = await transaction.save();

    res.status(201).json(savedTransaction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// UPDATE a transaction
router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid transaction ID" });
    }

    const { title, amount, type, category, paymentMethod, date, description } =
      req.body;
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
      if (!VALID_TYPES.includes(type)) {
        return res.status(400).json({ message: "Invalid transaction type" });
      }
      updates.type = type;
    }

    if (category !== undefined) {
      if (!String(category).trim()) {
        return res.status(400).json({ message: "Category cannot be empty" });
      }
      updates.category = String(category).trim();
    }

    if (paymentMethod !== undefined) {
      if (!VALID_PAYMENT_METHODS.includes(paymentMethod)) {
        return res.status(400).json({ message: "Invalid payment method" });
      }
      updates.paymentMethod = paymentMethod;
    }

    if (date !== undefined) {
      updates.date = date;
    }

    if (description !== undefined) {
      updates.description = String(description).trim();
    }

    const updatedTransaction = await Transaction.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.userId
      },
      updates,
      { new: true, runValidators: true }
    );

    if (!updatedTransaction) {
      return res.status(404).json({
        message: "Transaction not found"
      });
    }

    res.status(200).json(updatedTransaction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE a transaction
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid transaction ID" });
    }

    const deletedTransaction = await Transaction.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId
    });

    if (!deletedTransaction) {
      return res.status(404).json({
        message: "Transaction not found"
      });
    }

    res.status(200).json({
      message: "Transaction deleted successfully"
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

export default router;
