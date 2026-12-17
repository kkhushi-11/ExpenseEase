import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01
    },
    type: {
      type: String,
      enum: ["income", "expense"],
      required: true
    },
    category: {
      type: String,
      required: true,
      trim: true
    },
    paymentMethod: {
      type: String,
      enum: ["Cash", "UPI", "Bank Transfer", "Card"],
      default: "UPI"
    },
    date: {
      type: Date,
      default: Date.now
    },
    description: {
      type: String,
      default: "",
      trim: true
    },
    recurringId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RecurringTransaction",
      default: null
    },
    recurringOccurrenceDate: {
      type: String,
      default: null
    }
  },
  { timestamps: true }
);

// Prevent duplicate transactions for the same recurring rule and occurrence date
transactionSchema.index(
  { userId: 1, recurringId: 1, recurringOccurrenceDate: 1 },
  {
    unique: true,
    partialFilterExpression: {
      recurringId: { $type: "objectId" },
      recurringOccurrenceDate: { $type: "string" }
    }
  }
);

const Transaction = mongoose.model("Transaction", transactionSchema);

export default Transaction;
