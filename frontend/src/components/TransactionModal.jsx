import { useState } from "react";
import { CATEGORIES, PAYMENT_METHODS } from "../utils/financeUtils";
import { CloseIcon } from "./Icons";

export function TransactionModal({
  open,
  editingId,
  formData,
  saving,
  onChange,
  onSubmit,
  onClose
}) {
  const [validationError, setValidationError] = useState("");

  if (!open) return null;

  const handleFormSubmit = (e) => {
    e.preventDefault();
    const trimmedName = formData.name.trim();
    const numericAmount = Number(formData.amount);

    if (!trimmedName) {
      setValidationError("Please enter a transaction name.");
      return;
    }

    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setValidationError("Please enter a valid amount greater than ₹0.");
      return;
    }

    if (!formData.date) {
      setValidationError("Please select a valid date.");
      return;
    }

    setValidationError("");
    onSubmit();
  };

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="tx-modal-title">
            {editingId !== null ? "Edit Transaction" : "Add New Transaction"}
          </h2>
          <button
            type="button"
            className="form-close-btn"
            onClick={onClose}
            aria-label="Close transaction modal"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleFormSubmit} noValidate>
          <div className="type-switcher" role="group" aria-label="Transaction type">
            <button
              type="button"
              className={`type-pill ${formData.type === "expense" ? "active expense" : ""}`}
              onClick={() =>
                onChange({ target: { name: "type", value: "expense" } })
              }
            >
              Expense
            </button>
            <button
              type="button"
              className={`type-pill ${formData.type === "income" ? "active income" : ""}`}
              onClick={() =>
                onChange({ target: { name: "type", value: "income" } })
              }
            >
              Income
            </button>
          </div>

          <div className="form-grid">
            <div className="form-field form-field--full">
              <label htmlFor="tx-name">Transaction Name</label>
              <input
                id="tx-name"
                type="text"
                name="name"
                placeholder="e.g. Grocery shopping, Monthly salary"
                value={formData.name}
                onChange={onChange}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="tx-category">Category</label>
              <select
                id="tx-category"
                name="category"
                value={formData.category}
                onChange={onChange}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="tx-payment-method">Payment Method</label>
              <select
                id="tx-payment-method"
                name="paymentMethod"
                value={formData.paymentMethod || "UPI"}
                onChange={onChange}
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="tx-amount">Amount (₹)</label>
              <input
                id="tx-amount"
                type="number"
                name="amount"
                placeholder="0.00"
                value={formData.amount}
                onChange={onChange}
                min="0.01"
                step="0.01"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="tx-date">Date</label>
              <input
                id="tx-date"
                type="date"
                name="date"
                value={formData.date}
                onChange={onChange}
                required
              />
            </div>

            <div className="form-field form-field--full">
              <label htmlFor="tx-notes">Notes / Description (Optional)</label>
              <textarea
                id="tx-notes"
                name="description"
                rows={2}
                placeholder="Add receipt details, merchant info, or personal notes..."
                value={formData.description || ""}
                onChange={onChange}
              />
            </div>
          </div>

          {validationError && (
            <p className="inline-error" role="alert">
              {validationError}
            </p>
          )}

          <div className="modal-actions">
            <button
              type="button"
              className="cancel-button"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button type="submit" className="add-button" disabled={saving}>
              {saving
                ? "Saving..."
                : editingId !== null
                ? "Update Transaction"
                : "Save Transaction"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
