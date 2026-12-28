import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CreditCard, Plus } from "lucide-react";
import type {
  Membership,
  Payment,
  PaymentMethod,
  PaymentStatus,
  SubscriptionPlan,
  UserRole,
} from "../types/gym";
import { StatusBadge } from "../components/StatusBadge";
import { ModalSheet } from "../components/ModalSheet";
import { ConfirmSheet } from "../components/ConfirmSheet";
import { RowActionsMenu } from "../components/RowActionsMenu";
import { FilterPopover } from "../components/FilterPopover";
import { SelectMenu } from "../components/SelectMenu";

interface PaymentsViewProps {
  payments: Payment[];
  memberships: Membership[];
  plans: SubscriptionPlan[];
  globalSearch: string;
  userRole: UserRole;
  initialMemberId: number | null;
  sheetOpen: boolean;
  onOpenCreate: () => void;
  onCloseSheet: () => void;
  onSave: (payload: Record<string, unknown>, editId?: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

const STATUS_FILTERS: Array<"All" | PaymentStatus> = ["All", "Paid", "Pending", "Failed"];
const METHODS: PaymentMethod[] = ["UPI", "Card", "Cash", "Net Banking"];

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatInr(amount: number): string {
  return `INR ${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function PaymentsView({
  payments,
  memberships,
  plans,
  globalSearch,
  userRole,
  initialMemberId,
  sheetOpen,
  onOpenCreate,
  onCloseSheet,
  onSave,
  onDelete,
}: PaymentsViewProps) {
  const isAdmin = userRole === "admin";
  const [statusFilter, setStatusFilter] = useState<"All" | PaymentStatus>("All");
  const [methodFilter, setMethodFilter] = useState<"all" | PaymentMethod>("all");
  const [planFilter, setPlanFilter] = useState("all");
  const [refFilter, setRefFilter] = useState("");
  const [dateAfter, setDateAfter] = useState("");

  const [editing, setEditing] = useState<Payment | null>(null);
  const [deleting, setDeleting] = useState<Payment | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [membershipId, setMembershipId] = useState("");
  const [planId, setPlanId] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(todayIso());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("UPI");
  const [status, setStatus] = useState<PaymentStatus>("Paid");
  const [referenceNo, setReferenceNo] = useState("");

  const isFormOpen = sheetOpen || editing !== null;

  useEffect(() => {
    if (!sheetOpen) return;
    const targetMemberId =
      initialMemberId !== null
        ? String(initialMemberId)
        : memberships[0]
          ? String(memberships[0].id)
          : "";
    setMembershipId(targetMemberId);
    const member = memberships.find((m) => String(m.id) === targetMemberId);
    const targetPlanId = member
      ? String(member.plan_id)
      : plans[0]
        ? String(plans[0].id)
        : "";
    setPlanId(targetPlanId);
    const matchedPlan = plans.find((p) => String(p.id) === targetPlanId);
    setAmount(matchedPlan ? String(matchedPlan.price) : "");
  }, [sheetOpen, initialMemberId, memberships, plans]);

  const paidTotal = payments
    .filter((p) => p.status === "Paid")
    .reduce((acc, p) => acc + Number(p.amount), 0);
  const pendingTotal = payments
    .filter((p) => p.status === "Pending")
    .reduce((acc, p) => acc + Number(p.amount), 0);

  const extraFilterCount =
    (methodFilter !== "all" ? 1 : 0) +
    (planFilter !== "all" ? 1 : 0) +
    (refFilter.trim() ? 1 : 0) +
    (dateAfter ? 1 : 0);

  const filtered = useMemo(() => {
    const query = globalSearch.trim().toLowerCase();
    const refNeedle = refFilter.trim().toLowerCase();
    return payments.filter((p) => {
      const matchesStatus = statusFilter === "All" || p.status === statusFilter;
      const matchesMethod = methodFilter === "all" || p.payment_method === methodFilter;
      const matchesPlan = planFilter === "all" || String(p.plan_id) === planFilter;
      const matchesRef = !refNeedle || p.reference_no.toLowerCase().includes(refNeedle);
      const matchesDate = !dateAfter || p.payment_date >= dateAfter;
      const matchesSearch =
        !query ||
        (p.member_name ?? "").toLowerCase().includes(query) ||
        (p.plan_name ?? "").toLowerCase().includes(query) ||
        p.reference_no.toLowerCase().includes(query) ||
        p.payment_method.toLowerCase().includes(query);
      return (
        matchesStatus &&
        matchesMethod &&
        matchesPlan &&
        matchesRef &&
        matchesDate &&
        matchesSearch
      );
    });
  }, [payments, globalSearch, statusFilter, methodFilter, planFilter, refFilter, dateAfter]);

  function syncPlanAmount(nextPlanId: string) {
    setPlanId(nextPlanId);
    const matched = plans.find((p) => String(p.id) === nextPlanId);
    if (matched) {
      setAmount(String(matched.price));
    }
  }

  function handleMemberChange(nextMemberId: string) {
    setMembershipId(nextMemberId);
    const member = memberships.find((m) => String(m.id) === nextMemberId);
    if (member) {
      syncPlanAmount(String(member.plan_id));
    }
  }

  function openEdit(item: Payment) {
    setFormError(null);
    setEditing(item);
    setMembershipId(String(item.membership_id));
    setPlanId(String(item.plan_id));
    setAmount(String(item.amount));
    setPaymentDate(item.payment_date);
    setPaymentMethod(item.payment_method);
    setStatus(item.status);
    setReferenceNo(item.reference_no);
  }

  function resetAndClose() {
    setEditing(null);
    setFormError(null);
    setMembershipId("");
    setPlanId("");
    setAmount("");
    setPaymentDate(todayIso());
    setPaymentMethod("UPI");
    setStatus("Paid");
    setReferenceNo("");
    onCloseSheet();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);

    const chosenMemberId = membershipId || (memberships[0] ? String(memberships[0].id) : "");
    const fallbackPlanId =
      planId ||
      (memberships.find((m) => String(m.id) === chosenMemberId)?.plan_id
        ? String(memberships.find((m) => String(m.id) === chosenMemberId)?.plan_id)
        : plans[0]
          ? String(plans[0].id)
          : "");

    if (!chosenMemberId || !fallbackPlanId) {
      setFormError("Ensure at least one membership and one subscription plan exist first.");
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          membership_id: Number(chosenMemberId),
          plan_id: Number(fallbackPlanId),
          amount: Number(amount),
          payment_date: paymentDate,
          payment_method: paymentMethod,
          status,
          reference_no: referenceNo,
        },
        editing?.id,
      );
      resetAndClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save payment.");
    } finally {
      setSaving(false);
    }
  }

  const effectiveMemberId = membershipId || (memberships[0] ? String(memberships[0].id) : "");
  const effectivePlanId =
    planId ||
    (memberships.find((m) => String(m.id) === effectiveMemberId)?.plan_id
      ? String(memberships.find((m) => String(m.id) === effectiveMemberId)?.plan_id)
      : plans[0]
        ? String(plans[0].id)
        : "");

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Payments</h1>
        <p className="page-subtitle">
          {isAdmin
            ? "Track membership dues, billing references, and settlement status."
            : "Payment records for members assigned to you."}
        </p>
      </div>

      <section className="kpi-strip" aria-label="Payment Summary">
        <div className="kpi-cell">
          <span className="kpi-label">Total records</span>
          <p className="kpi-value">{payments.length}</p>
          <p className="kpi-hint">Logged payment entries</p>
        </div>
        <div className="kpi-cell">
          <span className="kpi-label">Collected</span>
          <p className="kpi-value">{formatInr(paidTotal)}</p>
          <p className="kpi-hint">Cleared payments</p>
        </div>
        <div className="kpi-cell">
          <span className="kpi-label">Pending</span>
          <p className="kpi-value">{formatInr(pendingTotal)}</p>
          <p className="kpi-hint">Awaiting confirmation</p>
        </div>
      </section>

      <div className="controls-row">
        <div className="segmented" role="tablist" aria-label="Filter payments by status">
          {STATUS_FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={statusFilter === item}
              className={`segment-btn ${statusFilter === item ? "is-selected" : ""}`}
              onClick={() => setStatusFilter(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="controls-actions">
          <FilterPopover
            activeCount={extraFilterCount}
            onClear={() => {
              setMethodFilter("all");
              setPlanFilter("all");
              setRefFilter("");
              setDateAfter("");
            }}
          >
            <label className="field">
              <span className="field-label">Reference ID</span>
              <input
                className="input"
                placeholder="UPI-2026..."
                value={refFilter}
                onChange={(e) => setRefFilter(e.target.value)}
              />
            </label>
            <label className="field">
              <span className="field-label">Paid after</span>
              <input
                type="date"
                className="input"
                value={dateAfter}
                onChange={(e) => setDateAfter(e.target.value)}
              />
            </label>
            <div className="field">
              <span className="field-label">Method</span>
              <SelectMenu
                ariaLabel="Filter by payment method"
                value={methodFilter}
                onChange={(val) => setMethodFilter(val as "all" | PaymentMethod)}
                options={[
                  { value: "all", label: "Any method" },
                  ...METHODS.map((m) => ({ value: m, label: m })),
                ]}
              />
            </div>
            <div className="field">
              <span className="field-label">Plan</span>
              <SelectMenu
                ariaLabel="Filter by plan"
                value={planFilter}
                onChange={setPlanFilter}
                options={[
                  { value: "all", label: "Any plan" },
                  ...plans.map((p) => ({ value: String(p.id), label: p.name })),
                ]}
              />
            </div>
          </FilterPopover>

          {isAdmin && (
            <button type="button" className="btn btn-prominent" onClick={onOpenCreate}>
              <Plus size={16} aria-hidden="true" />
              <span>Record payment</span>
            </button>
          )}
        </div>
      </div>

      <div className="card table-wrap">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <CreditCard size={22} aria-hidden="true" />
            <p style={{ margin: 0 }}>No payment records match your current filter.</p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Reference</th>
                <th>Plan</th>
                <th>Method</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Status</th>
                {isAdmin && <th className="col-actions" aria-label="Actions" />}
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td className="cell-primary nowrap">{item.member_name}</td>
                  <td className="mono nowrap">{item.reference_no}</td>
                  <td className="nowrap">{item.plan_name}</td>
                  <td className="nowrap">{item.payment_method}</td>
                  <td className="cell-secondary nowrap">{item.payment_date}</td>
                  <td className="cell-primary nowrap">{formatInr(item.amount)}</td>
                  <td className="nowrap">
                    <StatusBadge status={item.status} />
                  </td>
                  {isAdmin && (
                    <td className="col-actions">
                      <RowActionsMenu
                        label={item.reference_no}
                        onEdit={() => openEdit(item)}
                        onDelete={() => {
                          setDeleteError(null);
                          setDeleting(item);
                        }}
                      />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {isAdmin && isFormOpen && (
        <ModalSheet
          title={editing ? "Edit payment record" : "Record payment"}
          subtitle="Link a payment to a member and subscription plan."
          onClose={resetAndClose}
          footer={
            <>
              <button
                type="button"
                className="btn btn-tinted"
                onClick={resetAndClose}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                form="payment-form"
                className="btn btn-prominent"
                disabled={saving}
              >
                {saving ? "Saving..." : editing ? "Save changes" : "Record payment"}
              </button>
            </>
          }
        >
          <form id="payment-form" onSubmit={handleSubmit} className="drawer-form">
            {formError && (
              <div className="banner is-error" role="alert">
                <span>{formError}</span>
              </div>
            )}

            <div className="field">
              <span className="field-label">Member *</span>
              <SelectMenu
                ariaLabel="Member"
                value={effectiveMemberId}
                onChange={handleMemberChange}
                options={memberships.map((m) => ({
                  value: String(m.id),
                  label: m.member_name,
                }))}
              />
            </div>

            <div className="field">
              <span className="field-label">Subscription plan *</span>
              <SelectMenu
                ariaLabel="Subscription plan"
                value={effectivePlanId}
                onChange={syncPlanAmount}
                options={plans.map((p) => ({
                  value: String(p.id),
                  label: `${p.name} (INR ${p.price})`,
                }))}
              />
            </div>

            <div className="field-row-2">
              <label className="field">
                <span className="field-label">Amount (INR) *</span>
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  className="input"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </label>

              <label className="field">
                <span className="field-label">Payment date *</span>
                <input
                  type="date"
                  className="input"
                  required
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                />
              </label>
            </div>

            <div className="field-row-2">
              <div className="field">
                <span className="field-label">Method</span>
                <SelectMenu
                  ariaLabel="Payment method"
                  value={paymentMethod}
                  onChange={(val) => setPaymentMethod(val as PaymentMethod)}
                  options={METHODS.map((method) => ({ value: method, label: method }))}
                />
              </div>

              <div className="field">
                <span className="field-label">Status</span>
                <SelectMenu
                  ariaLabel="Payment status"
                  value={status}
                  onChange={(val) => setStatus(val as PaymentStatus)}
                  options={[
                    { value: "Paid", label: "Paid" },
                    { value: "Pending", label: "Pending" },
                    { value: "Failed", label: "Failed" },
                  ]}
                />
              </div>
            </div>

            <label className="field">
              <span className="field-label">Reference number</span>
              <span className="field-help">Leave blank to auto-generate a unique ID.</span>
              <input
                className="input"
                placeholder="UPI-20261228-1001"
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
              />
            </label>
          </form>
        </ModalSheet>
      )}

      {deleting && (
        <ConfirmSheet
          title="Delete payment record"
          message={`Delete payment ${deleting.reference_no} for ${deleting.member_name}?`}
          error={deleteError}
          busy={saving}
          onCancel={() => {
            setDeleteError(null);
            setDeleting(null);
          }}
          onConfirm={async () => {
            setDeleteError(null);
            setSaving(true);
            try {
              await onDelete(deleting.id);
              setDeleting(null);
            } catch (err) {
              setDeleteError(err instanceof Error ? err.message : "Failed to delete payment.");
            } finally {
              setSaving(false);
            }
          }}
        />
      )}
    </>
  );
}
