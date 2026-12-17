import { useState } from "react";
import {
  EXPENSE_CATEGORIES,
  formatCurrency,
  formatMonthLabel,
  getCategoryColor,
  getCurrentMonthKey
} from "../utils/financeUtils";
import {
  PlusIcon,
  EditIcon,
  TrashIcon,
  CategoryIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  CloseIcon,
  WalletIcon
} from "./Icons";
import { ConfirmModal } from "./ConfirmModal";

const BUDGET_CATEGORY_OPTIONS = ["Overall", ...EXPENSE_CATEGORIES];

const getAlertStatus = (pct, spent, limit) => {
  if (spent > limit) {
    return { level: "exceeded", label: "Budget exceeded", barClass: "expense-bar" };
  }
  if (pct >= 90) {
    return { level: "critical", label: "90%+ critical alert", barClass: "expense-bar" };
  }
  if (pct >= 75) {
    return { level: "warning", label: "75%+ approaching limit", barClass: "warning-bar" };
  }
  return { level: "ok", label: "On track", barClass: "income-bar" };
};

export function BudgetsView({
  budgets,
  loading,
  transactions,
  onCreateBudget,
  onUpdateBudget,
  onDeleteBudget
}) {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey);
  const [showBudgetForm, setShowBudgetForm] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [budgetForm, setBudgetForm] = useState({
    category: "Food",
    month: getCurrentMonthKey(),
    limit: ""
  });
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Expenses for selected month
  const monthExpenses = transactions.filter(
    (item) =>
      item.type === "expense" &&
      item.date &&
      item.date.startsWith(selectedMonth)
  );
  const totalMonthSpent = monthExpenses.reduce(
    (sum, item) => sum + Number(item.amount),
    0
  );

  const spentByCategory = monthExpenses.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + Number(item.amount);
    return acc;
  }, {});

  const monthBudgets = budgets.filter((b) => b.month === selectedMonth);
  const overallBudget = monthBudgets.find((b) => b.category === "Overall");
  const categoryBudgets = monthBudgets.filter((b) => b.category !== "Overall");

  const effectiveTotalLimit = overallBudget
    ? Number(overallBudget.limit)
    : categoryBudgets.reduce((sum, b) => sum + Number(b.limit), 0);
  const effectiveSpent = overallBudget
    ? totalMonthSpent
    : categoryBudgets.reduce(
        (sum, b) => sum + (spentByCategory[b.category] || 0),
        0
      );
  const totalRemaining = effectiveTotalLimit - effectiveSpent;
  const overallPercent =
    effectiveTotalLimit > 0
      ? Math.round((effectiveSpent / effectiveTotalLimit) * 100)
      : 0;
  const overallStatus = getAlertStatus(
    overallPercent,
    effectiveSpent,
    effectiveTotalLimit
  );

  // Alerts across selected month's budgets
  const alertItems = monthBudgets
    .map((b) => {
      const spent =
        b.category === "Overall"
          ? totalMonthSpent
          : spentByCategory[b.category] || 0;
      const pct = b.limit > 0 ? Math.round((spent / b.limit) * 100) : 0;
      const status = getAlertStatus(pct, spent, b.limit);
      return { ...b, spent, pct, status };
    })
    .filter((b) => b.status.level !== "ok");

  // Budget History grouped by month
  const historyMonths = Array.from(new Set(budgets.map((b) => b.month)))
    .sort((a, b) => b.localeCompare(a));

  const openAddForm = () => {
    const used = new Set(monthBudgets.map((b) => b.category));
    const available =
      BUDGET_CATEGORY_OPTIONS.find((c) => !used.has(c)) || "Food";
    setEditingBudget(null);
    setBudgetForm({ category: available, month: selectedMonth, limit: "" });
    setFormError("");
    setShowBudgetForm(true);
  };

  const openEditForm = (budget) => {
    setEditingBudget(budget);
    setBudgetForm({
      category: budget.category,
      month: budget.month,
      limit: String(budget.limit)
    });
    setFormError("");
    setShowBudgetForm(true);
  };

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    const numericLimit = Number(budgetForm.limit);

    if (!Number.isFinite(numericLimit) || numericLimit <= 0) {
      setFormError("Please enter a valid monthly budget greater than ₹0.");
      return;
    }

    setFormError("");
    setSaving(true);
    try {
      const payload = {
        category: budgetForm.category,
        month: budgetForm.month,
        limit: numericLimit
      };
      if (editingBudget) {
        await onUpdateBudget(editingBudget.id, payload);
      } else {
        await onCreateBudget(payload);
      }
      setShowBudgetForm(false);
      setEditingBudget(null);
    } catch (err) {
      setFormError(err.message || "Unable to save budget.");
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteBudget = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDeleteBudget(deleteTarget.id, deleteTarget.category);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="budgets-view page-transition">
      {/* Alert Banner for 75% / 90% / Exceeded Budgets */}
      {alertItems.length > 0 && (
        <div className="budget-alerts-banner" role="status">
          <AlertTriangleIcon size={18} />
          <div>
            <strong>
              {alertItems.length} Budget{" "}
              {alertItems.length === 1 ? "Alert" : "Alerts"} for{" "}
              {formatMonthLabel(selectedMonth)}:
            </strong>{" "}
            {alertItems
              .map((a) => `${a.category} (${a.pct}% used)`)
              .join(" · ")}
          </div>
        </div>
      )}

      {/* Monthly Budget Overview */}
      <section className="content-section">
        <div className="section-heading">
          <div>
            <h2>Monthly Budget Overview</h2>
            <p>
              Budget limits and spending progress for{" "}
              <strong>{formatMonthLabel(selectedMonth)}</strong>
            </p>
          </div>

          <div className="budget-header-actions">
            <input
              type="month"
              className="month-picker-input"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Select budget month"
            />
            <button type="button" className="add-button" onClick={openAddForm}>
              <PlusIcon size={16} />
              <span>Add Budget</span>
            </button>
          </div>
        </div>

        <div className="kpi-grid kpi-grid--3">
          <div className="budget-stat-card">
            <span>
              {overallBudget ? "Monthly Overall Limit" : "Combined Category Limits"}
            </span>
            <h3>{formatCurrency(effectiveTotalLimit)}</h3>
            <small>{monthBudgets.length} configured budgets</small>
          </div>

          <div className="budget-stat-card">
            <span>Spent in {formatMonthLabel(selectedMonth)}</span>
            <h3>{formatCurrency(effectiveSpent)}</h3>
            <small>{overallPercent}% of limit utilized</small>
          </div>

          <div className="budget-stat-card">
            <span>{totalRemaining >= 0 ? "Remaining Budget" : "Over Budget"}</span>
            <h3 className={totalRemaining >= 0 ? "income" : "expense"}>
              {formatCurrency(Math.abs(totalRemaining))}
            </h3>
            <small>
              {totalRemaining >= 0 ? "Available to spend" : "Exceeded monthly cap"}
            </small>
          </div>
        </div>

        {monthBudgets.length > 0 && (
          <div className="overall-budget-bar">
            <div className="overview-label-row">
              <span>Overall Monthly Utilization</span>
              <strong>{overallPercent}%</strong>
            </div>
            <div className="progress">
              <div
                className={overallStatus.barClass}
                style={{ width: `${Math.min(100, overallPercent)}%` }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Category & Overall Budget Cards */}
      {loading ? (
        <div className="budget-cards-grid">
          {[1, 2, 3].map((n) => (
            <div key={n} className="budget-card">
              <div className="skeleton-box" style={{ height: 145, width: "100%" }} />
            </div>
          ))}
        </div>
      ) : monthBudgets.length === 0 ? (
        <section className="content-section">
          <div className="empty-state">
            <p className="empty-state-title">
              No budgets set for {formatMonthLabel(selectedMonth)}
            </p>
            <p>
              Add an Overall monthly limit or category-specific limits to receive
              75%, 90%, and overspending alerts.
            </p>
            <button type="button" className="add-button" onClick={openAddForm}>
              <PlusIcon size={16} />
              <span>Create Budget</span>
            </button>
          </div>
        </section>
      ) : (
        <div className="budget-cards-grid">
          {monthBudgets.map((budget) => {
            const isOverall = budget.category === "Overall";
            const spent = isOverall
              ? totalMonthSpent
              : spentByCategory[budget.category] || 0;
            const limit = Number(budget.limit);
            const remaining = limit - spent;
            const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
            const barWidth = Math.min(100, pct);
            const status = getAlertStatus(pct, spent, limit);
            const catColor = isOverall
              ? "#10b981"
              : getCategoryColor(budget.category);

            return (
              <div
                key={budget.id}
                className={`budget-card ${
                  status.level === "exceeded" || status.level === "critical"
                    ? "budget-card--exceeded"
                    : status.level === "warning"
                    ? "budget-card--warning"
                    : ""
                }`}
              >
                <div className="budget-card-header">
                  <div className="tx-name-cell">
                    <span
                      className="tx-category-icon"
                      style={{
                        color: catColor,
                        backgroundColor: `${catColor}1f`,
                        borderColor: `${catColor}38`
                      }}
                    >
                      {isOverall ? (
                        <WalletIcon size={17} />
                      ) : (
                        <CategoryIcon category={budget.category} size={17} />
                      )}
                    </span>
                    <div>
                      <h3>{isOverall ? "Overall Monthly" : budget.category}</h3>
                      <span className="budget-limit-label">
                        Limit: {formatCurrency(limit)}
                      </span>
                    </div>
                  </div>

                  <div className="action-buttons">
                    <button
                      type="button"
                      className="edit-button"
                      onClick={() => openEditForm(budget)}
                      aria-label={`Edit ${budget.category} budget`}
                    >
                      <EditIcon size={13} />
                    </button>
                    <button
                      type="button"
                      className="delete-button"
                      onClick={() => setDeleteTarget(budget)}
                      aria-label={`Delete ${budget.category} budget`}
                    >
                      <TrashIcon size={13} />
                    </button>
                  </div>
                </div>

                <div className="budget-amounts-row">
                  <div>
                    <small>Spent</small>
                    <strong>{formatCurrency(spent)}</strong>
                  </div>
                  <div className="text-right">
                    <small>{remaining < 0 ? "Exceeded by" : "Remaining"}</small>
                    <strong className={remaining < 0 ? "expense" : "income"}>
                      {formatCurrency(Math.abs(remaining))}
                    </strong>
                  </div>
                </div>

                <div className="progress">
                  <div
                    className={status.barClass}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>

                <div className="budget-card-footer">
                  <span className="budget-pct">{pct}% used</span>

                  {status.level === "exceeded" || status.level === "critical" ? (
                    <span className="budget-alert budget-alert--danger">
                      <AlertTriangleIcon size={13} />
                      <span>{status.label}</span>
                    </span>
                  ) : status.level === "warning" ? (
                    <span className="budget-alert budget-alert--warning">
                      <AlertTriangleIcon size={13} />
                      <span>{status.label}</span>
                    </span>
                  ) : (
                    <span className="budget-alert budget-alert--ok">
                      <CheckCircleIcon size={13} />
                      <span>{status.label}</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Budget History */}
      {historyMonths.length > 0 && (
        <section className="content-section" style={{ marginTop: 24 }}>
          <div className="section-heading">
            <div>
              <h2>Budget History</h2>
              <p>Compare configured monthly limits against actual spending</p>
            </div>
          </div>

          <div className="history-list">
            {historyMonths.map((monthKey) => {
              const items = budgets.filter((b) => b.month === monthKey);
              const overall = items.find((b) => b.category === "Overall");
              const catItems = items.filter((b) => b.category !== "Overall");
              const totalLimit = overall
                ? overall.limit
                : catItems.reduce((s, b) => s + Number(b.limit), 0);

              const spentForMonth = transactions
                .filter(
                  (t) =>
                    t.type === "expense" &&
                    t.date &&
                    t.date.startsWith(monthKey)
                )
                .reduce((s, t) => s + Number(t.amount), 0);

              const pct =
                totalLimit > 0
                  ? Math.round((spentForMonth / totalLimit) * 100)
                  : 0;

              return (
                <button
                  type="button"
                  key={monthKey}
                  className={`history-row ${
                    monthKey === selectedMonth ? "active" : ""
                  }`}
                  onClick={() => setSelectedMonth(monthKey)}
                >
                  <div>
                    <strong>{formatMonthLabel(monthKey)}</strong>
                    <span>{items.length} budget rules</span>
                  </div>
                  <div className="history-metrics">
                    <span>
                      Spent {formatCurrency(spentForMonth)} /{" "}
                      {formatCurrency(totalLimit)}
                    </span>
                    <span
                      className={`count-pill ${
                        spentForMonth > totalLimit ? "expense" : "income"
                      }`}
                    >
                      {pct}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Add / Edit Budget Modal */}
      {showBudgetForm && (
        <div
          className="modal-overlay"
          onClick={() => setShowBudgetForm(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="budget-modal-title"
        >
          <div
            className="modal-card modal-card--sm"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2 id="budget-modal-title">
                {editingBudget ? "Edit Budget" : "Add Budget"}
              </h2>
              <button
                type="button"
                className="form-close-btn"
                onClick={() => setShowBudgetForm(false)}
                aria-label="Close budget form"
              >
                <CloseIcon size={16} />
              </button>
            </div>

            <form className="modal-form" onSubmit={handleSaveBudget} noValidate>
              <div className="form-field">
                <label htmlFor="budget-month">Month</label>
                <input
                  id="budget-month"
                  type="month"
                  value={budgetForm.month}
                  onChange={(e) =>
                    setBudgetForm({ ...budgetForm, month: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="budget-category">Scope / Category</label>
                <select
                  id="budget-category"
                  value={budgetForm.category}
                  onChange={(e) =>
                    setBudgetForm({ ...budgetForm, category: e.target.value })
                  }
                >
                  {BUDGET_CATEGORY_OPTIONS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === "Overall" ? "Overall Monthly Budget" : cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="budget-limit">Monthly Limit (₹)</label>
                <input
                  id="budget-limit"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="e.g. 8000"
                  value={budgetForm.limit}
                  onChange={(e) =>
                    setBudgetForm({ ...budgetForm, limit: e.target.value })
                  }
                  required
                />
              </div>

              {formError && (
                <p className="inline-error" role="alert">
                  {formError}
                </p>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setShowBudgetForm(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="add-button" disabled={saving}>
                  {saving
                    ? "Saving..."
                    : editingBudget
                    ? "Update Budget"
                    : "Save Budget"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Budget"
        message={
          deleteTarget
            ? `Remove the ${deleteTarget.category} budget for ${formatMonthLabel(
                deleteTarget.month
              )}?`
            : ""
        }
        confirmText="Delete Budget"
        loading={deleting}
        onConfirm={confirmDeleteBudget}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
