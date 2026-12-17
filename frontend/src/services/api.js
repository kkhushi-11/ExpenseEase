const API_BASE = "http://localhost:5000/api";
const API_URL = `${API_BASE}/transactions`;
const AUTH_URL = `${API_BASE}/auth`;
const GOALS_URL = `${API_BASE}/goals`;
const BUDGETS_URL = `${API_BASE}/budgets`;
const REPORTS_URL = `${API_BASE}/reports`;
const RECURRING_URL = `${API_BASE}/recurring`;
const INSIGHTS_URL = `${API_BASE}/insights`;

export const getAuthHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("token")}`
});

const parseResponse = async (response, fallbackMessage) => {
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (response.status === 401) {
    const err = new Error(
      (data && data.message) || "Session expired. Please sign in again."
    );
    err.status = 401;
    throw err;
  }

  if (!response.ok) {
    throw new Error((data && data.message) || fallbackMessage);
  }

  return data;
};

// Formatters
const formatTransaction = (item) => ({
  ...item,
  id: item._id,
  name: item.title,
  amount: Number(item.amount),
  paymentMethod: item.paymentMethod || "Unspecified",
  description: item.description || "",
  date: item.date ? item.date.split("T")[0] : ""
});

const formatGoal = (item) => ({
  ...item,
  id: item._id,
  targetAmount: Number(item.targetAmount),
  currentAmount: Number(item.currentAmount),
  deadline: item.deadline ? item.deadline.split("T")[0] : ""
});

const formatBudget = (item) => ({
  ...item,
  id: item._id,
  limit: Number(item.limit)
});

const formatRecurring = (item) => ({
  ...item,
  id: item._id,
  amount: Number(item.amount),
  paymentMethod: item.paymentMethod || "UPI",
  description: item.description || "",
  startDate: item.startDate ? item.startDate.split("T")[0] : "",
  nextRunDate: item.nextRunDate ? item.nextRunDate.split("T")[0] : "",
  lastGeneratedDate: item.lastGeneratedDate
    ? item.lastGeneratedDate.split("T")[0]
    : null
});

// ================= TRANSACTIONS =================

export const getTransactions = async () => {
  const response = await fetch(API_URL, {
    headers: getAuthHeaders()
  });
  const data = await parseResponse(response, "Failed to fetch transactions");
  return data.map(formatTransaction);
};

export const addTransaction = async (transaction) => {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders()
    },
    body: JSON.stringify({
      title: transaction.name,
      amount: Number(transaction.amount),
      type: transaction.type,
      category: transaction.category,
      paymentMethod: transaction.paymentMethod || "UPI",
      date: transaction.date,
      description: transaction.description || ""
    })
  });
  const data = await parseResponse(response, "Failed to add transaction");
  return formatTransaction(data);
};

export const updateTransaction = async (id, transaction) => {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders()
    },
    body: JSON.stringify({
      title: transaction.name,
      amount: Number(transaction.amount),
      type: transaction.type,
      category: transaction.category,
      paymentMethod: transaction.paymentMethod || "UPI",
      date: transaction.date,
      description: transaction.description || ""
    })
  });
  const data = await parseResponse(response, "Failed to update transaction");
  return formatTransaction(data);
};

export const deleteTransaction = async (id) => {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders()
  });
  return parseResponse(response, "Failed to delete transaction");
};

// ================= AUTH & PROFILE =================

export const signupUser = async (userData) => {
  const response = await fetch(`${AUTH_URL}/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(userData)
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Signup failed");
  }
  return data;
};

export const loginUser = async (credentials) => {
  const response = await fetch(`${AUTH_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials)
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Login failed");
  }

  localStorage.setItem("token", data.token);
  localStorage.setItem("user", JSON.stringify(data.user));
  return data;
};

export const logoutUser = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
};

export const getUserProfile = async () => {
  const response = await fetch(`${AUTH_URL}/profile`, {
    headers: getAuthHeaders()
  });
  const data = await parseResponse(response, "Failed to load profile");
  localStorage.setItem("user", JSON.stringify(data.user));
  return data.user;
};

export const updateUserProfile = async (profileUpdates) => {
  const response = await fetch(`${AUTH_URL}/profile`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders()
    },
    body: JSON.stringify(profileUpdates)
  });
  const data = await parseResponse(response, "Failed to update profile");
  localStorage.setItem("user", JSON.stringify(data.user));
  return data.user;
};

export const changeUserPassword = async ({ currentPassword, newPassword }) => {
  const response = await fetch(`${AUTH_URL}/change-password`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders()
    },
    body: JSON.stringify({ currentPassword, newPassword })
  });
  return parseResponse(response, "Failed to change password");
};

// ================= SAVINGS GOALS =================

export const getGoals = async () => {
  const response = await fetch(GOALS_URL, {
    headers: getAuthHeaders()
  });
  const data = await parseResponse(response, "Failed to fetch savings goals");
  return data.map(formatGoal);
};

export const createGoal = async (goalData) => {
  const response = await fetch(GOALS_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders()
    },
    body: JSON.stringify(goalData)
  });
  const data = await parseResponse(response, "Failed to create savings goal");
  return formatGoal(data);
};

export const updateGoal = async (id, goalData) => {
  const response = await fetch(`${GOALS_URL}/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders()
    },
    body: JSON.stringify(goalData)
  });
  const data = await parseResponse(response, "Failed to update savings goal");
  return formatGoal(data);
};

export const contributeToGoal = async (id, amount) => {
  const response = await fetch(`${GOALS_URL}/${id}/contribute`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders()
    },
    body: JSON.stringify({ amount: Number(amount) })
  });
  const data = await parseResponse(response, "Failed to add funds to goal");
  return formatGoal(data);
};

export const deleteGoal = async (id) => {
  const response = await fetch(`${GOALS_URL}/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders()
  });
  return parseResponse(response, "Failed to delete savings goal");
};

// ================= BUDGETS =================

export const getBudgets = async (month) => {
  const url = month
    ? `${BUDGETS_URL}?month=${encodeURIComponent(month)}`
    : BUDGETS_URL;
  const response = await fetch(url, {
    headers: getAuthHeaders()
  });
  const data = await parseResponse(response, "Failed to fetch budgets");
  return data.map(formatBudget);
};

export const createBudget = async (budgetData) => {
  const response = await fetch(BUDGETS_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders()
    },
    body: JSON.stringify(budgetData)
  });
  const data = await parseResponse(response, "Failed to create budget");
  return formatBudget(data);
};

export const updateBudget = async (id, budgetData) => {
  const response = await fetch(`${BUDGETS_URL}/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders()
    },
    body: JSON.stringify(budgetData)
  });
  const data = await parseResponse(response, "Failed to update budget");
  return formatBudget(data);
};

export const deleteBudget = async (id) => {
  const response = await fetch(`${BUDGETS_URL}/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders()
  });
  return parseResponse(response, "Failed to delete budget");
};

// ================= REPORTS =================

export const getReportSummary = async ({
  period = "monthly",
  month,
  year,
  paymentMethod = "All"
}) => {
  const params = new URLSearchParams({ period, paymentMethod });
  if (period === "monthly" && month) params.set("month", month);
  if (period === "yearly" && year) params.set("year", year);

  const response = await fetch(`${REPORTS_URL}/summary?${params.toString()}`, {
    headers: getAuthHeaders()
  });
  return parseResponse(response, "Failed to fetch financial report");
};

export const downloadReportCsv = async ({
  period = "monthly",
  month,
  year,
  paymentMethod = "All"
}) => {
  const params = new URLSearchParams({ period, paymentMethod });
  if (period === "monthly" && month) params.set("month", month);
  if (period === "yearly" && year) params.set("year", year);

  const response = await fetch(`${REPORTS_URL}/export/csv?${params.toString()}`, {
    headers: getAuthHeaders()
  });
  if (!response.ok) {
    throw new Error("Failed to export CSV report");
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const label = period === "yearly" ? year : month;
  link.download = `expenseease-report-${label}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

// ================= RECURRING TRANSACTIONS =================

export const getRecurringTransactions = async () => {
  const response = await fetch(RECURRING_URL, {
    headers: getAuthHeaders()
  });
  const data = await parseResponse(
    response,
    "Failed to fetch recurring transactions"
  );
  return {
    rules: data.rules.map(formatRecurring),
    generatedCount: data.generatedCount || 0
  };
};

export const createRecurringTransaction = async (ruleData) => {
  const response = await fetch(RECURRING_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders()
    },
    body: JSON.stringify(ruleData)
  });
  const data = await parseResponse(
    response,
    "Failed to create recurring transaction"
  );
  return {
    rule: formatRecurring(data.rule),
    generatedCount: data.generatedCount || 0
  };
};

export const updateRecurringTransaction = async (id, ruleData) => {
  const response = await fetch(`${RECURRING_URL}/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders()
    },
    body: JSON.stringify(ruleData)
  });
  const data = await parseResponse(
    response,
    "Failed to update recurring transaction"
  );
  return formatRecurring(data);
};

export const toggleRecurringTransaction = async (id) => {
  const response = await fetch(`${RECURRING_URL}/${id}/toggle`, {
    method: "PATCH",
    headers: getAuthHeaders()
  });
  const data = await parseResponse(
    response,
    "Failed to toggle recurring transaction"
  );
  return formatRecurring(data);
};

export const deleteRecurringTransaction = async (id) => {
  const response = await fetch(`${RECURRING_URL}/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders()
  });
  return parseResponse(response, "Failed to delete recurring transaction");
};

// ================= SMART INSIGHTS =================

export const getSpendingInsights = async () => {
  const response = await fetch(INSIGHTS_URL, {
    headers: getAuthHeaders()
  });
  return parseResponse(response, "Failed to fetch spending insights");
};
