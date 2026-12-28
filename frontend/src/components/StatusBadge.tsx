import { AlertCircle, CheckCircle2, Clock } from "lucide-react";

interface StatusBadgeProps {
  status: string;
}

const POSITIVE = new Set(["Active", "Paid"]);
const DANGER = new Set(["Expired", "Failed"]);

export function StatusBadge({ status }: StatusBadgeProps) {
  if (POSITIVE.has(status)) {
    return (
      <span className="status-pill is-positive">
        <CheckCircle2 size={14} strokeWidth={2.2} aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }
  if (DANGER.has(status)) {
    return (
      <span className="status-pill is-danger">
        <AlertCircle size={14} strokeWidth={2.2} aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }
  return (
    <span className="status-pill is-neutral">
      <Clock size={14} strokeWidth={2.2} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
