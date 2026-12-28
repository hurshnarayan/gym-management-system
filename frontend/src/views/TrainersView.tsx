import { useMemo, useState, type FormEvent } from "react";
import { Plus, UserCheck } from "lucide-react";
import type { Trainer, TrainerStatus, UserRole } from "../types/gym";
import { StatusBadge } from "../components/StatusBadge";
import { ModalSheet } from "../components/ModalSheet";
import { ConfirmSheet } from "../components/ConfirmSheet";
import { RowActionsMenu } from "../components/RowActionsMenu";
import { FilterPopover } from "../components/FilterPopover";
import { SelectMenu } from "../components/SelectMenu";

interface TrainersViewProps {
  trainers: Trainer[];
  globalSearch: string;
  userRole: UserRole;
  sheetOpen: boolean;
  onOpenCreate: () => void;
  onCloseSheet: () => void;
  onSave: (payload: Record<string, unknown>, editId?: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

const STATUS_FILTERS: Array<"All" | TrainerStatus> = ["All", "Active", "On Leave"];

export function TrainersView({
  trainers,
  globalSearch,
  userRole,
  sheetOpen,
  onOpenCreate,
  onCloseSheet,
  onSave,
  onDelete,
}: TrainersViewProps) {
  const isAdmin = userRole === "admin";
  const [statusFilter, setStatusFilter] = useState<"All" | TrainerStatus>("All");
  const [specialtyFilter, setSpecialtyFilter] = useState("");
  const [minAssigned, setMinAssigned] = useState("");

  const [editing, setEditing] = useState<Trainer | null>(null);
  const [deleting, setDeleting] = useState<Trainer | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<TrainerStatus>("Active");

  const isFormOpen = sheetOpen || editing !== null;
  const activeCount = trainers.filter((t) => t.status === "Active").length;
  const leaveCount = trainers.length - activeCount;
  const extraFilterCount =
    (specialtyFilter.trim() ? 1 : 0) + (minAssigned.trim() ? 1 : 0);

  const filtered = useMemo(() => {
    const query = globalSearch.trim().toLowerCase();
    const specNeedle = specialtyFilter.trim().toLowerCase();
    const minCount = minAssigned.trim() ? Number(minAssigned) : null;

    return trainers.filter((t) => {
      const matchesStatus = statusFilter === "All" || t.status === statusFilter;
      const matchesSpec = !specNeedle || t.specialty.toLowerCase().includes(specNeedle);
      const matchesMin =
        minCount === null || Number.isNaN(minCount) || (t.assigned_members ?? 0) >= minCount;
      const matchesSearch =
        !query ||
        t.full_name.toLowerCase().includes(query) ||
        t.specialty.toLowerCase().includes(query) ||
        t.email.toLowerCase().includes(query);
      return matchesStatus && matchesSpec && matchesMin && matchesSearch;
    });
  }, [trainers, globalSearch, statusFilter, specialtyFilter, minAssigned]);

  function openEdit(item: Trainer) {
    setFormError(null);
    setEditing(item);
    setFullName(item.full_name);
    setSpecialty(item.specialty);
    setPhone(item.phone);
    setEmail(item.email);
    setStatus(item.status);
  }

  function resetAndClose() {
    setEditing(null);
    setFormError(null);
    setFullName("");
    setSpecialty("");
    setPhone("");
    setEmail("");
    setStatus("Active");
    onCloseSheet();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      await onSave(
        {
          full_name: fullName,
          specialty,
          phone,
          email,
          status,
        },
        editing?.id,
      );
      resetAndClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save trainer.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Trainers</h1>
        <p className="page-subtitle">
          {isAdmin
            ? "Add and manage coaches directly without switching accounts."
            : "Coaching roster, specialties, and member assignments."}
        </p>
      </div>

      <section className="kpi-strip" aria-label="Trainer Summary">
        <div className="kpi-cell">
          <span className="kpi-label">All trainers</span>
          <p className="kpi-value">{trainers.length}</p>
          <p className="kpi-hint">Total registered coaches</p>
        </div>
        <div className="kpi-cell">
          <span className="kpi-label">Active</span>
          <p className="kpi-value">{activeCount}</p>
          <p className="kpi-hint">Taking coaching sessions</p>
        </div>
        <div className="kpi-cell">
          <span className="kpi-label">On leave</span>
          <p className="kpi-value">{leaveCount}</p>
          <p className="kpi-hint">Temporarily unavailable</p>
        </div>
      </section>

      <div className="controls-row">
        <div className="segmented" role="tablist" aria-label="Filter trainers by status">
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
              setSpecialtyFilter("");
              setMinAssigned("");
            }}
          >
            <label className="field">
              <span className="field-label">Specialty</span>
              <input
                className="input"
                placeholder="Strength, HIIT..."
                value={specialtyFilter}
                onChange={(e) => setSpecialtyFilter(e.target.value)}
              />
            </label>
            <label className="field">
              <span className="field-label">Min assigned members</span>
              <input
                type="number"
                min={0}
                className="input"
                placeholder="0"
                value={minAssigned}
                onChange={(e) => setMinAssigned(e.target.value)}
              />
            </label>
          </FilterPopover>

          {isAdmin && (
            <button type="button" className="btn btn-prominent" onClick={onOpenCreate}>
              <Plus size={16} aria-hidden="true" />
              <span>Add trainer</span>
            </button>
          )}
        </div>
      </div>

      <div className="card table-wrap">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <UserCheck size={22} aria-hidden="true" />
            <p style={{ margin: 0 }}>No trainers match your current filter.</p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Trainer</th>
                <th>Trainer ID</th>
                <th>Specialty</th>
                <th>Assigned members</th>
                <th>Status</th>
                {isAdmin && <th className="col-actions" aria-label="Actions" />}
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="cell-primary">{item.full_name}</div>
                    <div className="cell-secondary">
                      <span>{item.email}</span>
                      {" · "}
                      <span className="nowrap">{item.phone}</span>
                    </div>
                  </td>
                  <td className="mono nowrap">trn_{String(item.id).padStart(4, "0")}</td>
                  <td className="nowrap">{item.specialty}</td>
                  <td className="cell-primary nowrap">{item.assigned_members ?? 0}</td>
                  <td className="nowrap">
                    <StatusBadge status={item.status} />
                  </td>
                  {isAdmin && (
                    <td className="col-actions">
                      <RowActionsMenu
                        label={item.full_name}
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
          title={editing ? "Edit trainer" : "New trainer"}
          subtitle="Add coach contact information and primary training specialty."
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
                form="trainer-form"
                className="btn btn-prominent"
                disabled={saving}
              >
                {saving ? "Saving..." : editing ? "Save changes" : "Add trainer"}
              </button>
            </>
          }
        >
          <form id="trainer-form" onSubmit={handleSubmit} className="drawer-form">
            {formError && (
              <div className="banner is-error" role="alert">
                <span>{formError}</span>
              </div>
            )}

            <label className="field">
              <span className="field-label">Full name *</span>
              <input
                className="input"
                required
                placeholder="Arjun Mehta"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </label>

            <label className="field">
              <span className="field-label">Specialty *</span>
              <span className="field-help">Focus area displayed during member assignment.</span>
              <input
                className="input"
                required
                placeholder="Strength & Conditioning"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
              />
            </label>

            <label className="field">
              <span className="field-label">Phone number *</span>
              <input
                className="input"
                required
                placeholder="+91 98450 11223"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </label>

            <label className="field">
              <span className="field-label">Email address *</span>
              <input
                type="email"
                className="input"
                required
                placeholder="trainer@gym.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <div className="field">
              <span className="field-label">Availability status</span>
              <SelectMenu
                ariaLabel="Availability status"
                value={status}
                onChange={(val) => setStatus(val as TrainerStatus)}
                options={[
                  { value: "Active", label: "Active" },
                  { value: "On Leave", label: "On Leave" },
                ]}
              />
            </div>
          </form>
        </ModalSheet>
      )}

      {deleting && (
        <ConfirmSheet
          title="Delete trainer"
          message={`Remove trainer ${deleting.full_name}? Assigned members will become unassigned.`}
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
              setDeleteError(err instanceof Error ? err.message : "Failed to delete trainer.");
            } finally {
              setSaving(false);
            }
          }}
        />
      )}
    </>
  );
}
