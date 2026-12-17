import express from "express";
import Transaction from "../models/Transaction.js";
import Budget from "../models/Budget.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

const getMonthKey = (d) =>
  `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;

const getPreviousMonthKey = (monthKey) => {
  const [y, m] = monthKey.split("-").map(Number);
  if (m === 1) return `${y - 1}-12`;
  return `${y}-${String(m - 1).padStart(2, "0")}`;
};

// GET rule-based spending insights from user's real MongoDB data
router.get("/", async (req, res) => {
  try {
    const [transactions, budgets] = await Promise.all([
      Transaction.find({ userId: req.user.userId }).sort({ date: -1 }),
      Budget.find({ userId: req.user.userId })
    ]);

    const expenses = transactions.filter((t) => t.type === "expense");
    const totalExpenses = expenses.reduce((s, t) => s + Number(t.amount), 0);

    // 1. Highest spending category (overall and current month)
    const catTotals = new Map();
    for (const tx of expenses) {
      const prev = catTotals.get(tx.category) || {
        category: tx.category,
        amount: 0,
        count: 0
      };
      prev.amount += Number(tx.amount);
      prev.count += 1;
      catTotals.set(tx.category, prev);
    }

    const sortedCategories = Array.from(catTotals.values()).sort(
      (a, b) => b.amount - a.amount
    );
    const highestCategory = sortedCategories[0]
      ? {
          ...sortedCategories[0],
          sharePercent:
            totalExpenses > 0
              ? Math.round((sortedCategories[0].amount / totalExpenses) * 100)
              : 0
        }
      : null;

    // 2. Monthly spending comparisons (current vs previous month)
    const now = new Date();
    const currentMonth = getMonthKey(now);
    const previousMonth = getPreviousMonthKey(currentMonth);

    const summarizeMonth = (monthKey) => {
      const items = transactions.filter(
        (t) => t.date && t.date.toISOString().startsWith(monthKey)
      );
      const income = items
        .filter((t) => t.type === "income")
        .reduce((s, t) => s + Number(t.amount), 0);
      const spent = items
        .filter((t) => t.type === "expense")
        .reduce((s, t) => s + Number(t.amount), 0);
      return {
        month: monthKey,
        income,
        expenses: spent,
        savings: income - spent,
        count: items.length
      };
    };

    const currentStats = summarizeMonth(currentMonth);
    const previousStats = summarizeMonth(previousMonth);

    const expenseChangePct =
      previousStats.expenses > 0
        ? Math.round(
            ((currentStats.expenses - previousStats.expenses) /
              previousStats.expenses) *
              100
          )
        : null;

    const incomeChangePct =
      previousStats.income > 0
        ? Math.round(
            ((currentStats.income - previousStats.income) /
              previousStats.income) *
              100
          )
        : null;

    // 3. Unusual expense detection (leave-one-out category/overall baseline)
    const unusualExpenses = [];
    const byCategory = new Map();
    for (const tx of expenses) {
      if (!byCategory.has(tx.category)) byCategory.set(tx.category, []);
      byCategory.get(tx.category).push(tx);
    }

    for (const tx of expenses) {
      const amt = Number(tx.amount);
      const catGroup = byCategory.get(tx.category) || [];

      if (catGroup.length >= 2) {
        const otherSum = catGroup.reduce((s, x) => s + Number(x.amount), 0) - amt;
        const otherAvg = otherSum / (catGroup.length - 1);
        if (otherAvg > 0 && amt >= otherAvg * 2 && amt - otherAvg >= 500) {
          const ratio = (amt / otherAvg).toFixed(1);
          unusualExpenses.push({
            id: tx._id,
            title: tx.title,
            category: tx.category,
            amount: amt,
            date: tx.date ? tx.date.toISOString().split("T")[0] : "",
            baselineAverage: Math.round(otherAvg),
            reason: `${ratio}x higher than your typical ${tx.category} expense (avg ₹${Math.round(
              otherAvg
            ).toLocaleString("en-IN")})`
          });
        }
      } else if (expenses.length >= 4) {
        const otherOverallAvg = (totalExpenses - amt) / (expenses.length - 1);
        if (
          otherOverallAvg > 0 &&
          amt >= otherOverallAvg * 2.5 &&
          amt - otherOverallAvg >= 1000
        ) {
          const ratio = (amt / otherOverallAvg).toFixed(1);
          unusualExpenses.push({
            id: tx._id,
            title: tx.title,
            category: tx.category,
            amount: amt,
            date: tx.date ? tx.date.toISOString().split("T")[0] : "",
            baselineAverage: Math.round(otherOverallAvg),
            reason: `${ratio}x higher than your overall average expense (₹${Math.round(
              otherOverallAvg
            ).toLocaleString("en-IN")})`
          });
        }
      }
    }

    // 4. Rule-based saving suggestions derived strictly from user's data
    const suggestions = [];

    if (highestCategory && highestCategory.sharePercent >= 35) {
      const tenPctSave = Math.round(highestCategory.amount * 0.1);
      suggestions.push({
        id: "top-category-trim",
        type: "category",
        title: `Optimize ${highestCategory.category} spending`,
        detail: `${highestCategory.category} accounts for ${highestCategory.sharePercent}% of your expenses (₹${highestCategory.amount.toLocaleString(
          "en-IN"
        )}). Trimming it by 10% would save ₹${tenPctSave.toLocaleString(
          "en-IN"
        )}.`
      });
    }

    if (expenseChangePct !== null && expenseChangePct >= 15) {
      const diff = currentStats.expenses - previousStats.expenses;
      suggestions.push({
        id: "mom-spike",
        type: "trend",
        title: `Monthly spending up ${expenseChangePct}%`,
        detail: `You spent ₹${diff.toLocaleString(
          "en-IN"
        )} more this month than last month. Review recent discretionary purchases to stay on track.`
      });
    } else if (expenseChangePct !== null && expenseChangePct <= -10) {
      const savedDiff = previousStats.expenses - currentStats.expenses;
      suggestions.push({
        id: "mom-drop",
        type: "positive",
        title: `Spending reduced by ${Math.abs(expenseChangePct)}%`,
        detail: `Great progress — you spent ₹${savedDiff.toLocaleString(
          "en-IN"
        )} less this month than last month. Consider transferring this difference to a Savings Goal.`
      });
    }

    if (currentStats.income > 0) {
      const rate = Math.round(
        (currentStats.savings / currentStats.income) * 100
      );
      if (rate < 20) {
        const targetSave = Math.round(currentStats.income * 0.2);
        const gap = Math.max(0, targetSave - currentStats.savings);
        suggestions.push({
          id: "savings-rate",
          type: "savings",
          title: `Boost your ${rate}% monthly savings rate`,
          detail: `Aiming for a 20% savings benchmark this month means setting aside ₹${targetSave.toLocaleString(
            "en-IN"
          )} (₹${gap.toLocaleString("en-IN")} more than current net savings).`
        });
      }
    }

    const curMonthBudgets = budgets.filter((b) => b.month === currentMonth);
    for (const b of curMonthBudgets) {
      const spent =
        b.category === "Overall"
          ? currentStats.expenses
          : expenses
              .filter(
                (t) =>
                  t.category === b.category &&
                  t.date &&
                  t.date.toISOString().startsWith(currentMonth)
              )
              .reduce((s, t) => s + Number(t.amount), 0);
      const pct = b.limit > 0 ? Math.round((spent / b.limit) * 100) : 0;
      if (pct >= 75) {
        suggestions.push({
          id: `budget-${b.category}`,
          type: pct > 100 ? "alert" : "warning",
          title: `${b.category} budget at ${pct}%`,
          detail:
            pct > 100
              ? `You exceeded your ${b.category} limit by ₹${(
                  spent - b.limit
                ).toLocaleString("en-IN")}. Pause non-essential spending in this category.`
              : `Only ₹${(b.limit - spent).toLocaleString(
                  "en-IN"
                )} remains in your ${b.category} budget for this month.`
        });
      }
    }

    if (unusualExpenses.length > 0) {
      suggestions.push({
        id: "unusual-alert",
        type: "warning",
        title: `${unusualExpenses.length} unusual ${
          unusualExpenses.length === 1 ? "expense" : "expenses"
        } detected`,
        detail: `Inspect high-value outliers like "${
          unusualExpenses[0].title
        }" (₹${unusualExpenses[0].amount.toLocaleString(
          "en-IN"
        )}) to see if they are one-off events or recurring leaks.`
      });
    }

    res.status(200).json({
      highestCategory,
      monthlyComparison: {
        current: currentStats,
        previous: previousStats,
        expenseChangePct,
        incomeChangePct
      },
      unusualExpenses: unusualExpenses.slice(0, 6),
      suggestions
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
