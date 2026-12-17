import { useState } from "react";
import {
  CATEGORIES,
  PAYMENT_METHODS,
  formatCurrency,
  formatDate,
  getCategoryColor
} from "../utils/financeUtils";
import {
  PlusIcon,
  EditIcon,
  TrashIcon,
  RepeatIcon,
  CategoryIcon,
  CloseIcon,
  CalendarIcon
} from "./Icons";
import { ConfirmModal } from "./ConfirmModal";

const getDaysUntil = (dateStr) => {
  if (!dateStr) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const next = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(next.getTime())) return null;
  return Math.ceil((next.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};

export function RecurringView({
  rules,
  loading,
  onCreateRule,
  onUpdateRule,
  onToggleRule,
  onDeleteRule
}) {
  const [showModal, setShowModal] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState(() => ({
    title: "",
    amount: "",
    type: "expense",
    category: "Bills",
    paymentMethod: "UPI",
    frequency: "monthly",
    startDate: new Date().toISOString().split("T")[0],
    description: ""
  }));
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const activeRules = rules.filter((r) => r.isActive);
  const upcomingRules = [...activeRules].sort((a, b) =>
    (a.nextRunDate || "").localeCompare(b.nextRunDate || "")
  );

  const openAddModal = () => {
    setEditingRule(null);
    setForm({
      title: "",
      amount: "",
      type: "expense",
      category: "Bills",
      paymentMethod: "UPI",
      frequency: "monthly",
      startDate: new Date().toISOString().split("T")[0],
      description: ""
    });
    setFormError("");
    setShowModal(true);
  };

  const openEditModal = (rule) => {
    setEditingRule(rule);
    setForm({
      title: rule.title,
      amount: String(rule.amount),
      type: rule.type,
      category: rule.category,
      paymentMethod: rule.paymentMethod || "UPI",
      frequency: rule.frequency,
      startDate: rule.nextRunDate || rule.startDate,
      description: rule.description || ""
    });
    setFormError("");
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = form.title.trim();
    const amt = Number(form.amount);
    if (!trimmed) {
      setFormError("Please enter a title for this recurring entry.");
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setFormError("Amount must be greater than ₹0.");
      return;
    }
    if (!form.startDate) {
      setFormError("Please choose a start / next run date.");
      return;
    }

    setFormError("");
    setSaving(true);
    try {
      if (editingRule) {
        await onUpdateRule(editingRule.id, {
          title: trimmed,
          amount: amt,
          type: form.type,
          category: form.category,
          paymentMethod: form.paymentMethod,
          frequency: form.frequency,
          nextRunDate: form.startDate,
          description: form.description.trim()
        });
      } else {
        await onCreateRule({
          title: trimmed,
          amount: amt,
          type: form.type,
          category: form.category,
          paymentMethod: form.paymentMethod,
          frequency: form.frequency,
          startDate: form.startDate,
          description: form.description.trim()
        });
      }
      setShowModal(false);
    } catch (err) {
      setFormError(err.message || "Unable to save recurring transaction.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDeleteRule(deleteTarget.id, deleteTarget.title);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="recurring-view page-transition">
      <section className="content-section">
        <div className="section-heading">
          <div>
            <div className="section-title-row">
              <h2>Recurring Transactions</h2>
              <span className="count-badge">{activeRules.length} active</span>
            </div>
            <p>
              Automate weekly, monthly, and yearly bills or salaries with built-in
              duplicate protection.
            </p>
          </div>

          <button type="button" className="add-button" onClick={openAddModal}>
            <PlusIcon size={16} />
            <span>Add Recurring</span>
          </button>
        </div>

        {/* Upcoming Transactions Strip */}
        {upcomingRules.length > 0 && (
          <div className="upcoming-section">
            <h3>Upcoming Scheduled Entries</h3>
            <div className="upcoming-grid">
              {upcomingRules.slice(0, 4).map((rule) => {
                const days = getDaysUntil(rule.nextRunDate);
                return (
                  <div className="upcoming-card" key={`up-${rule.id}`}>
                    <div className="upcoming-top">
                      <span className="category-pill">{rule.frequency}</span>
                      <span className="count-pill">
                        {days !== null && days <= 0
                          ? "Due now"
                          : `In ${days}d`}
                      </span>
                    </div>
                    <strong>{rule.title}</strong>
                    <div className="upcoming-bottom">
                      <span className={rule.type}>
                        {rule.type === "income" ? "+" : "-"}
                        {formatCurrency(rule.amount)}
                      </span>
                      <small>
                        <CalendarIcon size={12} /> {formatDate(rule.nextRunDate)}
                      </small>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* All Rules Table / List */}
      <section className="content-section">
        <div className="section-heading">
          <div>
            <h3>Configured Schedules</h3>
            <p>Pause, resume, edit, or delete recurring income and expenses</p>
          </div>
        </div>

        {loading ? (
          <div className="skeleton-list">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="skeleton-box"
                style={{ height: 58, width: "100%" }}
              />
            ))}
          </div>
        ) : rules.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-title">No recurring transactions yet</p>
            <p>
              Add rent, subscriptions, or salary schedules so they are recorded
              automatically without duplicates.
            </p>
            <button type="button" className="add-button" onClick={openAddModal}>
              <PlusIcon size={16} />
              <span>Create Schedule</span>
            </button>
          </div>
        ) : (
          <div className="transaction-table">
            <div className="table-header">
              <span>Schedule</span>
              <span>Frequency</span>
              <span>Next Run</span>
              <span>Amount</span>
              <span className="text-right">Actions</span>
            </div>

            {rules.map((rule) => {
              const catColor = getCategoryColor(rule.category);
              return (
                <div
                  className={`transaction-row ${
                    !rule.isActive ? "row-paused" : ""
                  }`}
                  key={rule.id}
                >
                  <div className="tx-name-cell">
                    <span
                      className="tx-category-icon"
                      style={{
                        color: catColor,
                        backgroundColor: `${catColor}1f`,
                        borderColor: `${catColor}38`
                      }}
                    >
                      <CategoryIcon category={rule.category} size={16} />
                    </span>
                    <div className="tx-name-meta">
                      <strong>{rule.title}</strong>
                      <span className="tx-type-tag" style={{ color: "var(--text-muted)" }}>
                        {rule.category} · {rule.paymentMethod || "UPI"}
                        {!rule.isActive ? " · Paused" : ""}
                      </span>
                    </div>
                  </div>

                  <div className="tx-category-cell">
                    <span className="category-pill">
                      <RepeatIcon size={12} />
                      <span style={{ marginLeft: 5, textTransform: "capitalize" }}>
                        {rule.frequency}
                      </span>
                    </span>
                  </div>

                  <div className="tx-date-cell">
                    <span>{formatDate(rule.nextRunDate)}</span>
                  </div>

                  <div className="tx-amount-cell">
                    <strong className={`amount-badge ${rule.type}`}>
                      {rule.type === "income" ? "+" : "-"}
                      {formatCurrency(rule.amount)}
                    </strong>
                  </div>

                  <div className="action-buttons">
                    <button
                      type="button"
                      className="clear-filters-btn"
                      style={{ padding: "6px 10px", fontSize: 12 }}
                      onClick={() => onToggleRule(rule.id)}
                    >
                      {rule.isActive ? "Pause" : "Resume"}
                    </button>
                    <button
                      type="button"
                      className="edit-button"
                      onClick={() => openEditModal(rule)}
                      aria-label={`Edit ${rule.title}`}
                    >
                      <EditIcon size={13} />
                    </button>
                    <button
                      type="button"
                      className="delete-button"
                      onClick={() => setDeleteTarget(rule)}
                      aria-label={`Delete ${rule.title}`}
                    >
                      <TrashIcon size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Add / Edit Recurring Modal */}
      {showModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="rec-modal-title"
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 id="rec-modal-title">
                {editingRule
                  ? "Edit Recurring Schedule"
                  : "New Recurring Schedule"}
              </h2>
              <button
                type="button"
                className="form-close-btn"
                onClick={() => setShowModal(false)}
                aria-label="Close recurring modal"
              >
                <CloseIcon size={16} />
              </button>
            </div>

            <form className="modal-form" onSubmit={handleSubmit} noValidate>
              <div className="type-switcher">
                <button
                  type="button"
                  className={`type-pill ${
                    form.type === "expense" ? "active expense" : ""
                  }`}
                  onClick={() => setForm({ ...form, type: "expense" })}
                >
                  Expense
                </button>
                <button
                  type="button"
                  className={`type-pill ${
                    form.type === "income" ? "active income" : ""
                  }`}
                  onClick={() => setForm({ ...form, type: "income" })}
                >
                  Income
                </button>
              </div>

              <div className="form-grid">
                <div className="form-field form-field--full">
                  <label htmlFor="rec-title">Title</label>
                  <input
                    id="rec-title"
                    type="text"
                    placeholder="e.g. Apartment Rent, Monthly Salary"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="rec-amount">Amount (₹)</label>
                  <input
                    id="rec-amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="0.00"
                    value={form.amount}
                    onChange={(e) =>
                      setForm({ ...form, amount: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="rec-freq">Frequency</label>
                  <select
                    id="rec-freq"
                    value={form.frequency}
                    onChange={(e) =>
                      setForm({ ...form, frequency: e.target.value })
                    }
                  >
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="rec-cat">Category</label>
                  <select
                    id="rec-cat"
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="rec-pm">Payment Method</label>
                  <select
                    id="rec-pm"
                    value={form.paymentMethod}
                    onChange={(e) =>
                      setForm({ ...form, paymentMethod: e.target.value })
                    }
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {pm}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field form-field--full">
                  <label htmlFor="rec-date">
                    {editingRule ? "Next Scheduled Date" : "Start Date"}
                  </label>
                  <input
                    id="rec-date"
                    type="date"
                    value={form.startDate}
                    onChange={(e) =>
                      setForm({ ...form, startDate: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="form-field form-field--full">
                  <label htmlFor="rec-desc">Notes (Optional)</label>
                  <input
                    id="rec-desc"
                    type="text"
                    placeholder="Optional description"
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                  />
                </div>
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
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="add-button" disabled={saving}>
                  {saving
                    ? "Saving..."
                    : editingRule
                    ? "Update Schedule"
                    : "Save Schedule"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Recurring Schedule"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.title}"? Previously generated transactions will stay in your history.`
            : ""
        }
        confirmText="Delete Schedule"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
