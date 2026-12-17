import { CheckCircleIcon, AlertTriangleIcon, CloseIcon } from "./Icons";

export function ToastContainer({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="toast-container" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`toast toast--${toast.type || "info"}`}
          role="status"
        >
          <span className="toast-icon">
            {toast.type === "error" || toast.type === "warning" ? (
              <AlertTriangleIcon size={17} />
            ) : (
              <CheckCircleIcon size={17} />
            )}
          </span>
          <span className="toast-message">{toast.message}</span>
          <button
            type="button"
            className="toast-close"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
          >
            <CloseIcon size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
