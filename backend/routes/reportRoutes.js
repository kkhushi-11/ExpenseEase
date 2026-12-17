import express from "express";
import Transaction from "../models/Transaction.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

const VALID_PAYMENT_METHODS = ["Cash", "UPI", "Bank Transfer", "Card"];

const parsePeriodBounds = (req) => {
  const period = req.query.period === "yearly" ? "yearly" : "monthly";
  const now = new Date();

  if (period === "yearly") {
    const yearStr = req.query.year || String(now.getFullYear());
    if (!/^\d{4}$/.test(yearStr)) {
      return { error: "Year must be in YYYY format" };
    }
    const year = Number(yearStr);
    return {
      period,
      label: yearStr,
      start: new Date(Date.UTC(year, 0, 1)),
      end: new Date(Date.UTC(year + 1, 0, 1))
    };
  }

  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const monthStr = req.query.month || defaultMonth;
  if (!/^\d{4}-\d{2}$/.test(monthStr)) {
    return { error: "Month must be in YYYY-MM format" };
  }
  const [y, m] = monthStr.split("-").map(Number);
  return {
    period,
    label: monthStr,
    start: new Date(Date.UTC(y, m - 1, 1)),
    end: new Date(Date.UTC(y, m, 1))
  };
};

const escapeCsv = (value) => {
  const str = String(value ?? "");
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
};

// GET financial report summary (monthly or yearly)
router.get("/summary", async (req, res) => {
  try {
    const bounds = parsePeriodBounds(req);
    if (bounds.error) {
      return res.status(400).json({ message: bounds.error });
    }

    const query = {
      userId: req.user.userId,
      date: { $gte: bounds.start, $lt: bounds.end }
    };

    if (req.query.paymentMethod && req.query.paymentMethod !== "All") {
      if (!VALID_PAYMENT_METHODS.includes(req.query.paymentMethod)) {
        return res.status(400).json({ message: "Invalid payment method" });
      }
      query.paymentMethod = req.query.paymentMethod;
    }

    const transactions = await Transaction.find(query).sort({ date: -1 });

    let totalIncome = 0;
    let totalExpenses = 0;
    const categoryMap = new Map();
    const paymentMap = new Map();
    const monthMap = new Map();

    for (const tx of transactions) {
      const amt = Number(tx.amount) || 0;
      if (tx.type === "income") {
        totalIncome += amt;
      } else {
        totalExpenses += amt;
      }

      // Category aggregation (expenses and income)
      const catKey = `${tx.type}:${tx.category}`;
      if (!categoryMap.has(catKey)) {
        categoryMap.set(catKey, {
          category: tx.category,
          type: tx.type,
          amount: 0,
          count: 0
        });
      }
      const catItem = categoryMap.get(catKey);
      catItem.amount += amt;
      catItem.count += 1;

      // Payment method aggregation
      const pmKey = tx.paymentMethod || "Unspecified";
      if (!paymentMap.has(pmKey)) {
        paymentMap.set(pmKey, {
          paymentMethod: pmKey,
          income: 0,
          expenses: 0,
          total: 0,
          count: 0
        });
      }
      const pmItem = paymentMap.get(pmKey);
      if (tx.type === "income") pmItem.income += amt;
      else pmItem.expenses += amt;
      pmItem.total += amt;
      pmItem.count += 1;

      // Monthly aggregation
      const monthKey = tx.date
        ? tx.date.toISOString().slice(0, 7)
        : bounds.label.slice(0, 7);
      if (!monthMap.has(monthKey)) {
        monthMap.set(monthKey, {
          month: monthKey,
          income: 0,
          expenses: 0,
          net: 0
        });
      }
      const mItem = monthMap.get(monthKey);
      if (tx.type === "income") mItem.income += amt;
      else mItem.expenses += amt;
      mItem.net = mItem.income - mItem.expenses;
    }

    const netSavings = totalIncome - totalExpenses;
    const savingsRate =
      totalIncome > 0 ? Math.round((netSavings / totalIncome) * 100) : 0;

    res.status(200).json({
      period: bounds.period,
      label: bounds.label,
      totalIncome,
      totalExpenses,
      netSavings,
      savingsRate,
      transactionCount: transactions.length,
      categoryBreakdown: Array.from(categoryMap.values()).sort(
        (a, b) => b.amount - a.amount
      ),
      paymentMethodBreakdown: Array.from(paymentMap.values()).sort(
        (a, b) => b.total - a.total
      ),
      monthlyBreakdown: Array.from(monthMap.values()).sort((a, b) =>
        a.month.localeCompare(b.month)
      ),
      transactions
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// EXPORT CSV report
router.get("/export/csv", async (req, res) => {
  try {
    const bounds = parsePeriodBounds(req);
    if (bounds.error) {
      return res.status(400).json({ message: bounds.error });
    }

    const query = {
      userId: req.user.userId,
      date: { $gte: bounds.start, $lt: bounds.end }
    };

    if (req.query.paymentMethod && req.query.paymentMethod !== "All") {
      if (!VALID_PAYMENT_METHODS.includes(req.query.paymentMethod)) {
        return res.status(400).json({ message: "Invalid payment method" });
      }
      query.paymentMethod = req.query.paymentMethod;
    }

    const transactions = await Transaction.find(query).sort({ date: -1 });

    const headers = [
      "Date",
      "Title",
      "Type",
      "Category",
      "Payment Method",
      "Amount (INR)",
      "Notes"
    ];

    const rows = transactions.map((tx) => [
      escapeCsv(tx.date ? tx.date.toISOString().split("T")[0] : ""),
      escapeCsv(tx.title),
      escapeCsv(tx.type),
      escapeCsv(tx.category),
      escapeCsv(tx.paymentMethod || "Unspecified"),
      escapeCsv(Number(tx.amount).toFixed(2)),
      escapeCsv(tx.description || "")
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join(
      "\r\n"
    );

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="expenseease-report-${bounds.label}.csv"`
    );
    res.status(200).send(csvContent);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
