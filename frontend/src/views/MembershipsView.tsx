import { useMemo, useState, type FormEvent } from "react";
import { CreditCard, Plus, Users } from "lucide-react";
import type {
  Membership,
  MembershipStatus,
  SubscriptionPlan,
  Trainer,
  UserRole,
} from "../types/gym";
import { StatusBadge } from "../components/StatusBadge";
import { ModalSheet } from "../components/ModalSheet";
import { ConfirmSheet } from "../components/ConfirmSheet";
import { RowActionsMenu } from "../components/RowActionsMenu";
import { FilterPopover } from "../components/FilterPopover";
import { SelectMenu } from "../components/SelectMenu";

interface MembershipsViewProps {
  memberships: Membership[];
  plans: SubscriptionPlan[];
  trainers: Trainer[];
  globalSearch: string;
  userRole: UserRole;
  sheetOpen: boolean;
  onOpenCreate: () => void;
  onCloseSheet: () => void;
  onRecordPayment: (membershipId: number) => void;
  onSave: (payload: Record<string, unknown>, editId?: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

const STATUS_FILTERS: Array<"All" | MembershipStatus> = ["All", "Active", "Paused", "Expired"];

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function MembershipsView({
  memberships,
  plans,
  trainers,
  globalSearch,
  userRole,
  sheetOpen,
  onOpenCreate,
  onCloseSheet,
  onRecordPayment,
  onSave,
  onDelete,
}: MembershipsViewProps) {
  const isAdmin = userRole === "admin";
  const [statusFilter, setStatusFilter] = useState<"All" | MembershipStatus>("All");
  const [planFilter, setPlanFilter] = useState("all");
  const [trainerFilter, setTrainerFilter] = useState("all");
  const [joinedAfter, setJoinedAfter] = useState("");
  const [memberIdSearch, setMemberIdSearch] = useState("");

  const [editing, setEditing] = useState<Membership | null>(null);
  const [deleting, setDeleting] = useState<Membership | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [memberName, setMemberName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [planId, setPlanId] = useState("");
  const [trainerId, setTrainerId] = useState("");
  const [startDate, setStartDate] = useState(todayIso());
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState<MembershipStatus>("Active");

  const isFormOpen = sheetOpen || editing !== null;
  const activeCount = memberships.filter((m) => m.status === "Active").length;
  const inactiveCount = memberships.length - activeCount;

  const extraFilterCount =
    (planFilter !== "all" ? 1 : 0) +
    (trainerFilter !== "all" ? 1 : 0) +
    (joinedAfter ? 1 : 0) +
    (memberIdSearch.trim() ? 1 : 0);

  const filtered = useMemo(() => {
    const query = globalSearch.trim().toLowerCase();
    const idNeedle = memberIdSearch.trim().toLowerCase();
    return memberships.filter((m) => {
      const formattedId = `mem_${String(m.id).padStart(4, "0")}`;
      const matchesStatus = statusFilter === "All" || m.status === statusFilter;
      const matchesPlan = planFilter === "all" || String(m.plan_id) === planFilter;
      const matchesTrainer =
        trainerFilter === "all" ||
        (trainerFilter === "unassigned"
          ? m.trainer_id === null
          : String(m.trainer_id) === trainerFilter);
      const matchesDate = !joinedAfter || m.start_date >= joinedAfter;
      const matchesId = !idNeedle || formattedId.includes(idNeedle) || String(m.id) === idNeedle;
      const matchesSearch =
        !query ||
        m.member_name.toLowerCase().includes(query) ||
        m.email.toLowerCase().includes(query) ||
        m.phone.toLowerCase().includes(query) ||
        (m.plan_name ?? "").toLowerCase().includes(query) ||
        (m.trainer_name ?? "").toLowerCase().includes(query);
      return (
        matchesStatus &&
        matchesPlan &&
        matchesTrainer &&
        matchesDate &&
        matchesId &&
        matchesSearch
      );
    });
  }, [
    memberships,
    globalSearch,
    statusFilter,
    planFilter,
    trainerFilter,
    joinedAfter,
    memberIdSearch,
  ]);

  function openEdit(item: Membership) {
    setFormError(null);
    setEditing(item);
    setMemberName(item.member_name);
    setEmail(item.email);
    setPhone(item.phone);
    setPlanId(String(item.plan_id));
    setTrainerId(item.trainer_id ? String(item.trainer_id) : "");
    setStartDate(item.start_date);
    setEndDate(item.end_date);
    setStatus(item.status);
  }

  function resetAndClose() {
    setEditing(null);
    setFormError(null);
    setMemberName("");
    setEmail("");
    setPhone("");
    setPlanId(plans[0] ? String(plans[0].id) : "");
    setTrainerId("");
    setStartDate(todayIso());
    setEndDate("");
    setStatus("Active");
    onCloseSheet();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    const chosenPlan = planId || (plans[0] ? String(plans[0].id) : "");
    if (!chosenPlan) {
      setFormError("Create at least one subscription plan before adding a member.");
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          member_name: memberName,
          email,
          phone,
          plan_id: Number(chosenPlan),
          trainer_id: trainerId ? Number(trainerId) : null,
          start_date: startDate,
          ...(endDate ? { end_date: endDate } : {}),
          status,
        },
        editing?.id,
      );
      resetAndClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save membership.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">{isAdmin ? "Memberships" : "My Members"}</h1>
        <p className="page-subtitle">
          {isAdmin
            ? "Manage member profiles, linked subscription plans, and assigned coaches."
            : "Members assigned to your coaching roster and their active plan details."}
        </p>
      </div>

      <section className="kpi-strip" aria-label="Membership Summary">
        <div className="kpi-cell">
          <span className="kpi-label">{isAdmin ? "All members" : "Assigned members"}</span>
          <p className="kpi-value">{memberships.length}</p>
          <p className="kpi-hint">Current visible roster</p>
        </div>
        <div className="kpi-cell">
          <span className="kpi-label">Active</span>
          <p className="kpi-value">{activeCount}</p>
          <p className="kpi-hint">Current gym floor access</p>
        </div>
        <div className="kpi-cell">
          <span className="kpi-label">Paused or expired</span>
          <p className="kpi-value">{inactiveCount}</p>
          <p className="kpi-hint">Requires renewal or resume</p>
        </div>
      </section>

      <div className="controls-row">
        <div className="segmented" role="tablist" aria-label="Filter memberships by status">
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
              setPlanFilter("all");
              setTrainerFilter("all");
              setJoinedAfter("");
              setMemberIdSearch("");
            }}
          >
            <label className="field">
              <span className="field-label">Member ID</span>
              <input
                className="input"
                placeholder="mem_0001"
                value={memberIdSearch}
                onChange={(e) => setMemberIdSearch(e.target.value)}
              />
            </label>
            <label className="field">
              <span className="field-label">Joined after</span>
              <input
                type="date"
                className="input"
                value={joinedAfter}
                onChange={(e) => setJoinedAfter(e.target.value)}
              />
            </label>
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
            <div className="field">
              <span className="field-label">Trainer</span>
              <SelectMenu
                ariaLabel="Filter by trainer"
                value={trainerFilter}
                onChange={setTrainerFilter}
                options={[
                  { value: "all", label: "Any trainer" },
                  { value: "unassigned", label: "Unassigned" },
                  ...trainers.map((t) => ({ value: String(t.id), label: t.full_name })),
                ]}
              />
            </div>
          </FilterPopover>

          {isAdmin && (
            <button type="button" className="btn btn-prominent" onClick={onOpenCreate}>
              <Plus size={16} aria-hidden="true" />
              <span>Add member</span>
            </button>
          )}
        </div>
      </div>

      <div className="card table-wrap">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <Users size={22} aria-hidden="true" />
            <p style={{ margin: 0 }}>No memberships match your current filter.</p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Member name</th>
                <th>Member ID</th>
                <th>Plan</th>
                <th>Trainer</th>
                <th>Term</th>
                <th>Status</th>
                <th className="col-actions" aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="cell-primary">{item.member_name}</div>
                    <div className="cell-secondary">
                      <span>{item.email}</span>
                      {" · "}
                      <span className="nowrap">{item.phone}</span>
                    </div>
                  </td>
                  <td className="mono nowrap">mem_{String(item.id).padStart(4, "0")}</td>
                  <td className="cell-primary nowrap">{item.plan_name}</td>
                  <td className="nowrap">{item.trainer_name ?? "Unassigned"}</td>
                  <td className="cell-secondary nowrap">
                    {item.start_date} to {item.end_date}
                  </td>
                  <td className="nowrap">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="col-actions">
                    <RowActionsMenu
                      label={item.member_name}
                      onEdit={() => openEdit(item)}
                      extraAction={
                        isAdmin
                          ? {
                              label: "Record payment",
                              icon: CreditCard,
                              onSelect: () => onRecordPayment(item.id),
                            }
                          : undefined
                      }
                      onDelete={
                        isAdmin
                          ? () => {
                              setDeleteError(null);
                              setDeleting(item);
                            }
                          : undefined
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {isFormOpen && (
        <ModalSheet
          title={editing ? "Edit membership" : "New membership"}
          subtitle="Enroll a member with a subscription plan and optional personal trainer."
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
                form="membership-form"
                className="btn btn-prominent"
                disabled={saving}
              >
                {saving ? "Saving..." : editing ? "Save changes" : "Create membership"}
              </button>
            </>
          }
        >
          <form id="membership-form" onSubmit={handleSubmit} className="drawer-form">
            {formError && (
              <div className="banner is-error" role="alert">
                <span>{formError}</span>
              </div>
            )}

            <label className="field">
              <span className="field-label">Member name *</span>
              <span className="field-help">Full legal name shown on membership records.</span>
              <input
                className="input"
                required
                placeholder="Harsh Narayan"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                disabled={!isAdmin}
              />
            </label>

            <label className="field">
              <span className="field-label">Email address *</span>
              <input
                type="email"
                className="input"
                required
                placeholder="member@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={!isAdmin}
              />
            </label>

            <label className="field">
              <span className="field-label">Phone number *</span>
              <input
                className="input"
                required
                placeholder="+91 99001 10001"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={!isAdmin}
              />
            </label>

            <div className="field">
              <span className="field-label">Subscription plan *</span>
              <SelectMenu
                ariaLabel="Subscription plan"
                value={planId || (plans[0] ? String(plans[0].id) : "")}
                onChange={setPlanId}
                disabled={!isAdmin}
                options={plans.map((p) => ({
                  value: String(p.id),
                  label: `${p.name} (${p.duration_months} mo · INR ${p.price})`,
                }))}
              />
            </div>

            {isAdmin && (
              <div className="field">
                <span className="field-label">Assigned trainer</span>
                <SelectMenu
                  ariaLabel="Assigned trainer"
                  value={trainerId}
                  onChange={setTrainerId}
                  options={[
                    { value: "", label: "No trainer assigned" },
                    ...trainers.map((t) => ({
                      value: String(t.id),
                      label: `${t.full_name} (${t.specialty})`,
                    })),
                  ]}
                />
              </div>
            )}

            <div className="field-row-2">
              <label className="field">
                <span className="field-label">Start date *</span>
                <input
                  type="date"
                  className="input"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  disabled={!isAdmin}
                />
              </label>

              <label className="field">
                <span className="field-label">End date</span>
                <input
                  type="date"
                  className="input"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  disabled={!isAdmin}
                />
              </label>
            </div>

            <div className="field">
              <span className="field-label">Membership status</span>
              <SelectMenu
                ariaLabel="Membership status"
                value={status}
                onChange={(val) => setStatus(val as MembershipStatus)}
                options={[
                  { value: "Active", label: "Active" },
                  { value: "Paused", label: "Paused" },
                  { value: "Expired", label: "Expired" },
                ]}
              />
            </div>
          </form>
        </ModalSheet>
      )}

      {deleting && (
        <ConfirmSheet
          title="Delete membership"
          message={`Remove ${deleting.member_name} from memberships? If payment records exist, delete or reassign those payments first.`}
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
              setDeleteError(err instanceof Error ? err.message : "Failed to delete membership.");
            } finally {
              setSaving(false);
            }
          }}
        />
      )}
    </>
  );
}
