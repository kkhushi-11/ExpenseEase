import { AlertTriangleIcon, CloseIcon } from "./Icons";

export function ConfirmModal({
  open,
  title,
  message,
  confirmText = "Delete",
  cancelText = "Cancel",
  variant = "danger",
  loading = false,
  onConfirm,
  onCancel
}) {
  if (!open) return null;

  return (
    <div
      className="modal-overlay"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div
        className="modal-card modal-card--sm"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="confirm-title-wrap">
            <span className={`confirm-badge confirm-badge--${variant}`}>
              <AlertTriangleIcon size={18} />
            </span>
            <h2 id="confirm-modal-title">{title}</h2>
          </div>
          <button
            type="button"
            className="form-close-btn"
            onClick={onCancel}
            aria-label="Close confirmation dialog"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <p className="confirm-message">{message}</p>

        <div className="modal-actions">
          <button
            type="button"
            className="cancel-button"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className={
              variant === "danger" ? "danger-solid-button" : "add-button"
            }
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Processing..." : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
