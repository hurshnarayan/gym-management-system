import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, X } from "lucide-react";

interface ConfirmSheetProps {
  title: string;
  message: string;
  confirmLabel?: string;
  error?: string | null;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmSheet({
  title,
  message,
  confirmLabel = "Delete Record",
  error = null,
  busy = false,
  onCancel,
  onConfirm,
}: ConfirmSheetProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  return createPortal(
    <div
      className="dialog-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div className="dialog-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 className="drawer-title">{title}</h2>
          <button
            type="button"
            className="btn-icon"
            aria-label="Close confirmation"
            onClick={onCancel}
          >
            <X size={18} />
          </button>
        </div>

        <p style={{ margin: 0, color: "var(--muted)" }}>{message}</p>

        {error && (
          <div className="banner is-error" role="alert">
            <div className="banner-content">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{error}</span>
            </div>
          </div>
        )}

        <div className="dialog-actions">
          <button type="button" className="btn btn-tinted" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-destructive"
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? "Deleting..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
