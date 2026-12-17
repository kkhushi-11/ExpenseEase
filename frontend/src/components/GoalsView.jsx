import { useState } from "react";
import { formatCurrency, formatDate } from "../utils/financeUtils";
import {
  PlusIcon,
  EditIcon,
  TrashIcon,
  TargetIcon,
  CloseIcon,
  CheckCircleIcon,
  CalendarIcon
} from "./Icons";
import { ConfirmModal } from "./ConfirmModal";

const getDaysRemaining = (deadlineStr) => {
  if (!deadlineStr) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${deadlineStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const diffMs = target.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
};

export function GoalsView({
  goals,
  loading,
  onCreateGoal,
  onUpdateGoal,
  onContributeGoal,
  onDeleteGoal
}) {
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [goalForm, setGoalForm] = useState({
    name: "",
    targetAmount: "",
    currentAmount: "0",
    deadline: ""
  });

  const [contributeTarget, setContributeTarget] = useState(null);
  const [contributeAmount, setContributeAmount] = useState("");
  const [contributeError, setContributeError] = useState("");
  const [contributing, setContributing] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const totalTarget = goals.reduce((sum, g) => sum + Number(g.targetAmount), 0);
  const totalSaved = goals.reduce((sum, g) => sum + Number(g.currentAmount), 0);
  const totalRemaining = Math.max(0, totalTarget - totalSaved);
  const completedCount = goals.filter(
    (g) => Number(g.currentAmount) >= Number(g.targetAmount)
  ).length;

  const openAddModal = () => {
    const defaultDate = new Date();
    defaultDate.setMonth(defaultDate.getMonth() + 6);
    setEditingGoal(null);
    setGoalForm({
      name: "",
      targetAmount: "",
      currentAmount: "0",
      deadline: defaultDate.toISOString().split("T")[0]
    });
    setFormError("");
    setShowGoalModal(true);
  };

  const openEditModal = (goal) => {
    setEditingGoal(goal);
    setGoalForm({
      name: goal.name,
      targetAmount: String(goal.targetAmount),
      currentAmount: String(goal.currentAmount),
      deadline: goal.deadline
    });
    setFormError("");
    setShowGoalModal(true);
  };

  const handleSaveGoal = async (e) => {
    e.preventDefault();
    const trimmedName = goalForm.name.trim();
    const target = Number(goalForm.targetAmount);
    const current = Number(goalForm.currentAmount || 0);

    if (!trimmedName) {
      setFormError("Please enter a goal name.");
      return;
    }
    if (!Number.isFinite(target) || target <= 0) {
      setFormError("Target amount must be greater than ₹0.");
      return;
    }
    if (!Number.isFinite(current) || current < 0) {
      setFormError("Current saved amount cannot be negative.");
      return;
    }
    if (!goalForm.deadline) {
      setFormError("Please select a target deadline.");
      return;
    }

    setFormError("");
    setSaving(true);
    try {
      const payload = {
        name: trimmedName,
        targetAmount: target,
        currentAmount: current,
        deadline: goalForm.deadline
      };
      if (editingGoal) {
        await onUpdateGoal(editingGoal.id, payload);
      } else {
        await onCreateGoal(payload);
      }
      setShowGoalModal(false);
    } catch (err) {
      setFormError(err.message || "Unable to save savings goal.");
    } finally {
      setSaving(false);
    }
  };

  const handleContributeSubmit = async (e) => {
    e.preventDefault();
    const amt = Number(contributeAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setContributeError("Enter an amount greater than ₹0.");
      return;
    }
    setContributeError("");
    setContributing(true);
    try {
      await onContributeGoal(contributeTarget.id, amt);
      setContributeTarget(null);
      setContributeAmount("");
    } catch (err) {
      setContributeError(err.message || "Unable to add funds.");
    } finally {
      setContributing(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDeleteGoal(deleteTarget.id, deleteTarget.name);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="goals-view page-transition">
      <section className="content-section">
        <div className="section-heading">
          <div>
            <div className="section-title-row">
              <h2>Savings Goals</h2>
              <span className="count-badge">{goals.length}</span>
            </div>
            <p>Plan targets, add contributions, and track completion deadlines.</p>
          </div>

          <button type="button" className="add-button" onClick={openAddModal}>
            <PlusIcon size={16} />
            <span>New Savings Goal</span>
          </button>
        </div>

        <div className="kpi-grid kpi-grid--4" style={{ marginBottom: 0 }}>
          <div className="budget-stat-card">
            <span>Active Goals</span>
            <h3>{goals.length}</h3>
            <small>{completedCount} completed</small>
          </div>
          <div className="budget-stat-card">
            <span>Total Saved</span>
            <h3 className="income">{formatCurrency(totalSaved)}</h3>
            <small>Across all goals</small>
          </div>
          <div className="budget-stat-card">
            <span>Total Target</span>
            <h3>{formatCurrency(totalTarget)}</h3>
            <small>Combined goal targets</small>
          </div>
          <div className="budget-stat-card">
            <span>Remaining to Save</span>
            <h3>{formatCurrency(totalRemaining)}</h3>
            <small>
              {totalTarget > 0
                ? `${Math.min(100, Math.round((totalSaved / totalTarget) * 100))}% overall progress`
                : "No targets yet"}
            </small>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="budget-cards-grid">
          {[1, 2, 3].map((n) => (
            <div key={n} className="budget-card">
              <div className="skeleton-box" style={{ height: 150, width: "100%" }} />
            </div>
          ))}
        </div>
      ) : goals.length === 0 ? (
        <section className="content-section">
          <div className="empty-state">
            <p className="empty-state-title">No savings goals yet</p>
            <p>
              Create goals like Emergency Fund, Vacation, or New Laptop to track
              your savings progress over time.
            </p>
            <button type="button" className="add-button" onClick={openAddModal}>
              <PlusIcon size={16} />
              <span>Create First Goal</span>
            </button>
          </div>
        </section>
      ) : (
        <div className="budget-cards-grid">
          {goals.map((goal) => {
            const target = Number(goal.targetAmount);
            const saved = Number(goal.currentAmount);
            const remaining = Math.max(0, target - saved);
            const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
            const isCompleted = saved >= target;
            const daysLeft = getDaysRemaining(goal.deadline);

            return (
              <div
                key={goal.id}
                className={`budget-card ${isCompleted ? "goal-card--completed" : ""}`}
              >
                <div className="budget-card-header">
                  <div className="tx-name-cell">
                    <span className="card-icon card-icon--emerald">
                      <TargetIcon size={17} />
                    </span>
                    <div className="tx-name-meta">
                      <h3>{goal.name}</h3>
                      <span className="budget-limit-label">
                        <CalendarIcon size={12} /> {formatDate(goal.deadline)}
                      </span>
                    </div>
                  </div>

                  <div className="action-buttons">
                    <button
                      type="button"
                      className="edit-button"
                      onClick={() => openEditModal(goal)}
                      aria-label={`Edit ${goal.name}`}
                    >
                      <EditIcon size={13} />
                    </button>
                    <button
                      type="button"
                      className="delete-button"
                      onClick={() => setDeleteTarget(goal)}
                      aria-label={`Delete ${goal.name}`}
                    >
                      <TrashIcon size={13} />
                    </button>
                  </div>
                </div>

                <div className="budget-amounts-row">
                  <div>
                    <small>Saved</small>
                    <strong className="income">{formatCurrency(saved)}</strong>
                  </div>
                  <div className="text-right">
                    <small>Remaining</small>
                    <strong>{formatCurrency(remaining)}</strong>
                  </div>
                </div>

                <div>
                  <div className="overview-label-row">
                    <span style={{ fontSize: 12 }}>
                      Target: {formatCurrency(target)}
                    </span>
                    <strong style={{ fontSize: 12 }}>{pct}%</strong>
                  </div>
                  <div className="progress">
                    <div
                      className="income-bar"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="budget-card-footer">
                  {isCompleted ? (
                    <span className="budget-alert budget-alert--ok">
                      <CheckCircleIcon size={13} />
                      <span>Goal achieved!</span>
                    </span>
                  ) : daysLeft !== null && daysLeft < 0 ? (
                    <span className="budget-alert budget-alert--danger">
                      <span>{Math.abs(daysLeft)}d overdue</span>
                    </span>
                  ) : (
                    <span className="count-pill">
                      {daysLeft === 0
                        ? "Due today"
                        : `${daysLeft} days left`}
                    </span>
                  )}

                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => {
                      setContributeTarget(goal);
                      setContributeAmount("");
                      setContributeError("");
                    }}
                  >
                    + Add Funds
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Goal Modal */}
      {showGoalModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowGoalModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="goal-modal-title"
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 id="goal-modal-title">
                {editingGoal ? "Edit Savings Goal" : "Create Savings Goal"}
              </h2>
              <button
                type="button"
                className="form-close-btn"
                onClick={() => setShowGoalModal(false)}
                aria-label="Close goal modal"
              >
                <CloseIcon size={16} />
              </button>
            </div>

            <form className="modal-form" onSubmit={handleSaveGoal} noValidate>
              <div className="form-grid">
                <div className="form-field form-field--full">
                  <label htmlFor="goal-name">Goal Name</label>
                  <input
                    id="goal-name"
                    type="text"
                    placeholder="e.g. Emergency Fund, Japan Trip"
                    value={goalForm.name}
                    onChange={(e) =>
                      setGoalForm({ ...goalForm, name: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="goal-target">Target Amount (₹)</label>
                  <input
                    id="goal-target"
                    type="number"
                    min="1"
                    step="1"
                    placeholder="50000"
                    value={goalForm.targetAmount}
                    onChange={(e) =>
                      setGoalForm({ ...goalForm, targetAmount: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="goal-current">Current Saved (₹)</label>
                  <input
                    id="goal-current"
                    type="number"
                    min="0"
                    step="1"
                    placeholder="0"
                    value={goalForm.currentAmount}
                    onChange={(e) =>
                      setGoalForm({ ...goalForm, currentAmount: e.target.value })
                    }
                  />
                </div>

                <div className="form-field form-field--full">
                  <label htmlFor="goal-deadline">Target Deadline</label>
                  <input
                    id="goal-deadline"
                    type="date"
                    value={goalForm.deadline}
                    onChange={(e) =>
                      setGoalForm({ ...goalForm, deadline: e.target.value })
                    }
                    required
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
                  onClick={() => setShowGoalModal(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="add-button" disabled={saving}>
                  {saving
                    ? "Saving..."
                    : editingGoal
                    ? "Update Goal"
                    : "Create Goal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Funds Modal */}
      {contributeTarget && (
        <div
          className="modal-overlay"
          onClick={() => setContributeTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="contribute-modal-title"
        >
          <div
            className="modal-card modal-card--sm"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2 id="contribute-modal-title">Add Funds to {contributeTarget.name}</h2>
              <button
                type="button"
                className="form-close-btn"
                onClick={() => setContributeTarget(null)}
                aria-label="Close add funds dialog"
              >
                <CloseIcon size={16} />
              </button>
            </div>

            <form className="modal-form" onSubmit={handleContributeSubmit} noValidate>
              <div className="form-field">
                <label htmlFor="contribute-amount">Amount to Add (₹)</label>
                <input
                  id="contribute-amount"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="e.g. 2500"
                  value={contributeAmount}
                  onChange={(e) => setContributeAmount(e.target.value)}
                  required
                />
              </div>

              {contributeError && (
                <p className="inline-error" role="alert">
                  {contributeError}
                </p>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setContributeTarget(null)}
                  disabled={contributing}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="add-button"
                  disabled={contributing}
                >
                  {contributing ? "Adding..." : "Add Funds"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Savings Goal"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"?`
            : ""
        }
        confirmText="Delete Goal"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
