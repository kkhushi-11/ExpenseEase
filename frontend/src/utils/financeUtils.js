export const CATEGORIES = [
  "Food",
  "Shopping",
  "Travel",
  "Bills",
  "Education",
  "Entertainment",
  "Income",
  "Other"
];

export const EXPENSE_CATEGORIES = [
  "Food",
  "Shopping",
  "Travel",
  "Bills",
  "Education",
  "Entertainment",
  "Other"
];

export const PAYMENT_METHODS = ["Cash", "UPI", "Bank Transfer", "Card"];

export const PAYMENT_METHOD_COLORS = {
  Cash: "#10b981",
  UPI: "#8b5cf6",
  "Bank Transfer": "#38bdf8",
  Card: "#f59e0b"
};

export const CATEGORY_COLORS = {
  Food: "#10b981",
  Shopping: "#38bdf8",
  Travel: "#8b5cf6",
  Bills: "#f59e0b",
  Education: "#06b6d4",
  Entertainment: "#f43f5e",
  Income: "#14b8a6",
  Other: "#94a3b8"
};

export const getCategoryColor = (category) =>
  CATEGORY_COLORS[category] || "#10b981";

export const formatCurrency = (amount) => {
  const num = Number(amount) || 0;
  const formatted = Math.abs(num).toLocaleString("en-IN", {
    maximumFractionDigits: 2
  });
  return num < 0 ? `-₹${formatted}` : `₹${formatted}`;
};

export const formatDate = (date) => {
  if (!date) return "—";
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
};

export const getUserInitials = (name) => {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

export const getFormattedToday = () =>
  new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric"
  });

export const getCurrentMonthKey = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
};

export const getPreviousMonthKey = (monthKey) => {
  const [yearStr, monthStr] = monthKey.split("-");
  let year = Number(yearStr);
  let month = Number(monthStr) - 1;
  if (month === 0) {
    month = 12;
    year -= 1;
  }
  return `${year}-${String(month).padStart(2, "0")}`;
};

export const formatMonthLabel = (monthKey) => {
  const [year, month] = monthKey.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  if (Number.isNaN(date.getTime())) return monthKey;
  return date.toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric"
  });
};

export const buildMonthlySeries = (transactions) => {
  const map = new Map();

  transactions.forEach((item) => {
    if (!item.date) return;
    const monthKey = item.date.slice(0, 7);
    if (!monthKey) return;

    if (!map.has(monthKey)) {
      map.set(monthKey, {
        monthKey,
        label: formatMonthLabel(monthKey),
        income: 0,
        expenses: 0,
        savings: 0
      });
    }

    const entry = map.get(monthKey);
    const amt = Number(item.amount) || 0;
    if (item.type === "income") {
      entry.income += amt;
    } else {
      entry.expenses += amt;
    }
    entry.savings = entry.income - entry.expenses;
  });

  return Array.from(map.values()).sort((a, b) =>
    a.monthKey.localeCompare(b.monthKey)
  );
};

export const buildCategoryData = (transactions) => {
  return transactions
    .filter((item) => item.type === "expense")
    .reduce((result, item) => {
      const existing = result.find((cat) => cat.name === item.category);
      if (existing) {
        existing.value += Number(item.amount) || 0;
      } else {
        result.push({
          name: item.category,
          value: Number(item.amount) || 0
        });
      }
      return result;
    }, [])
    .sort((a, b) => b.value - a.value);
};
