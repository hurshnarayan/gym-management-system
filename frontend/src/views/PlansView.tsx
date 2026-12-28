import { useMemo, useState, type FormEvent } from "react";
import { Layers, Plus } from "lucide-react";
import type { SubscriptionPlan, UserRole } from "../types/gym";
import { StatusBadge } from "../components/StatusBadge";
import { ModalSheet } from "../components/ModalSheet";
import { ConfirmSheet } from "../components/ConfirmSheet";
import { RowActionsMenu } from "../components/RowActionsMenu";
import { FilterPopover } from "../components/FilterPopover";
import { SelectMenu } from "../components/SelectMenu";

interface PlansViewProps {
  plans: SubscriptionPlan[];
  globalSearch: string;
  userRole: UserRole;
  sheetOpen: boolean;
  onOpenCreate: () => void;
  onCloseSheet: () => void;
  onSave: (payload: Record<string, unknown>, editId?: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export function PlansView({
  plans,
  globalSearch,
  userRole,
  sheetOpen,
  onOpenCreate,
  onCloseSheet,
  onSave,
  onDelete,
}: PlansViewProps) {
  const isAdmin = userRole === "admin";
  const [statusFilter, setStatusFilter] = useState<"All" | "Active" | "Inactive">("All");
  const [maxPrice, setMaxPrice] = useState("");
  const [durationFilter, setDurationFilter] = useState("all");

  const [editing, setEditing] = useState<SubscriptionPlan | null>(null);
  const [deleting, setDeleting] = useState<SubscriptionPlan | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [durationMonths, setDurationMonths] = useState("1");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);

  const isFormOpen = sheetOpen || editing !== null;
  const activeCount = plans.filter((p) => Boolean(p.is_active)).length;
  const inactiveCount = plans.length - activeCount;
  const extraFilterCount =
    (maxPrice.trim() ? 1 : 0) + (durationFilter !== "all" ? 1 : 0);

  const filtered = useMemo(() => {
    const query = globalSearch.trim().toLowerCase();
    const maxVal = maxPrice.trim() ? Number(maxPrice) : null;
    return plans.filter((p) => {
      const active = Boolean(p.is_active);
      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "Active" && active) ||
        (statusFilter === "Inactive" && !active);
      const matchesPrice =
        maxVal === null || Number.isNaN(maxVal) || Number(p.price) <= maxVal;
      const matchesDuration =
        durationFilter === "all" || String(p.duration_months) === durationFilter;
      const matchesSearch =
        !query ||
        p.name.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query);
      return matchesStatus && matchesPrice && matchesDuration && matchesSearch;
    });
  }, [plans, globalSearch, statusFilter, maxPrice, durationFilter]);

  function openEdit(item: SubscriptionPlan) {
    setFormError(null);
    setEditing(item);
    setName(item.name);
    setDurationMonths(String(item.duration_months));
    setPrice(String(item.price));
    setDescription(item.description);
    setIsActive(Boolean(item.is_active));
  }

  function resetAndClose() {
    setEditing(null);
    setFormError(null);
    setName("");
    setDurationMonths("1");
    setPrice("");
    setDescription("");
    setIsActive(true);
    onCloseSheet();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      await onSave(
        {
          name,
          duration_months: Number(durationMonths),
          price: Number(price),
          description,
          is_active: isActive,
        },
        editing?.id,
      );
      resetAndClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save plan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Subscription plans</h1>
        <p className="page-subtitle">
          Everything you offer across monthly, quarterly, and annual gym memberships.
        </p>
      </div>

      <section className="kpi-strip" aria-label="Plans Summary">
        <div className="kpi-cell">
          <span className="kpi-label">All plans</span>
          <p className="kpi-value">{plans.length}</p>
          <p className="kpi-hint">Every tier you created</p>
        </div>
        <div className="kpi-cell">
          <span className="kpi-label">Active</span>
          <p className="kpi-value">{activeCount}</p>
          <p className="kpi-hint">Members can enroll</p>
        </div>
        <div className="kpi-cell">
          <span className="kpi-label">Archived</span>
          <p className="kpi-value">{inactiveCount}</p>
          <p className="kpi-hint">Hidden from new signups</p>
        </div>
      </section>

      <div className="controls-row">
        <div className="segmented" role="tablist" aria-label="Filter plans by availability">
          {(["All", "Active", "Inactive"] as const).map((item) => (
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
              setMaxPrice("");
              setDurationFilter("all");
            }}
          >
            <div className="field">
              <span className="field-label">Duration</span>
              <SelectMenu
                ariaLabel="Filter by duration"
                value={durationFilter}
                onChange={setDurationFilter}
                options={[
                  { value: "all", label: "Any duration" },
                  { value: "1", label: "1 month" },
                  { value: "3", label: "3 months" },
                  { value: "6", label: "6 months" },
                  { value: "12", label: "12 months" },
                ]}
              />
            </div>
            <label className="field">
              <span className="field-label">Max price (INR)</span>
              <input
                type="number"
                min={0}
                className="input"
                placeholder="15000"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
              />
            </label>
          </FilterPopover>

          {isAdmin && (
            <button type="button" className="btn btn-prominent" onClick={onOpenCreate}>
              <Plus size={16} aria-hidden="true" />
              <span>Add plan</span>
            </button>
          )}
        </div>
      </div>

      <div className="card table-wrap">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <Layers size={22} aria-hidden="true" />
            <p style={{ margin: 0 }}>No subscription plans found.</p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Plan name</th>
                <th>Plan ID</th>
                <th>Duration</th>
                <th>Price</th>
                <th>Members</th>
                <th>Status</th>
                {isAdmin && <th className="col-actions" aria-label="Actions" />}
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="cell-primary">{item.name}</div>
                    <div className="cell-secondary">{item.description || "No description"}</div>
                  </td>
                  <td className="mono nowrap">pln_{String(item.id).padStart(4, "0")}</td>
                  <td className="nowrap">{item.duration_months} mo</td>
                  <td className="cell-primary nowrap">
                    INR {Number(item.price).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                  <td className="nowrap">{item.member_count ?? 0}</td>
                  <td className="nowrap">
                    <StatusBadge status={item.is_active ? "Active" : "Paused"} />
                  </td>
                  {isAdmin && (
                    <td className="col-actions">
                      <RowActionsMenu
                        label={item.name}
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
          title={editing ? "Edit plan" : "New subscription plan"}
          subtitle="Define billing duration, price, and gym floor access details."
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
                form="plan-form"
                className="btn btn-prominent"
                disabled={saving}
              >
                {saving ? "Saving..." : editing ? "Save changes" : "Create plan"}
              </button>
            </>
          }
        >
          <form id="plan-form" onSubmit={handleSubmit} className="drawer-form">
            {formError && (
              <div className="banner is-error" role="alert">
                <span>{formError}</span>
              </div>
            )}

            <label className="field">
              <span className="field-label">Name *</span>
              <span className="field-help">What members see during enrollment and billing.</span>
              <input
                className="input"
                required
                placeholder="Quarterly Pro"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>

            <label className="field">
              <span className="field-label">Description</span>
              <span className="field-help">A short line on what this plan includes.</span>
              <textarea
                className="textarea"
                placeholder="Gym floor, group conditioning, and 2 trainer check-ins"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>

            <div className="field-row-2">
              <label className="field">
                <span className="field-label">Duration (months) *</span>
                <input
                  type="number"
                  min={1}
                  max={60}
                  className="input"
                  required
                  value={durationMonths}
                  onChange={(e) => setDurationMonths(e.target.value)}
                />
              </label>

              <label className="field">
                <span className="field-label">Price (INR) *</span>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className="input"
                  required
                  placeholder="4000.00"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </label>
            </div>

            <div className="toggle-card">
              <div>
                <div className="toggle-title">Active for enrollment</div>
                <div className="toggle-desc">
                  Allow staff to select this plan for new memberships.
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isActive}
                aria-label="Plan active status"
                className={`switch ${isActive ? "is-on" : ""}`}
                onClick={() => setIsActive((prev) => !prev)}
              >
                <span className="switch-thumb" />
              </button>
            </div>
          </form>
        </ModalSheet>
      )}

      {deleting && (
        <ConfirmSheet
          title="Delete subscription plan"
          message={`Delete "${deleting.name}"? Plans referenced by existing memberships or payments cannot be removed.`}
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
              setDeleteError(
                err instanceof Error ? err.message : "Failed to delete subscription plan.",
              );
            } finally {
              setSaving(false);
            }
          }}
        />
      )}
    </>
  );
}
