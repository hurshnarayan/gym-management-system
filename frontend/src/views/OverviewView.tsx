import { ArrowRight, CreditCard, Layers } from "lucide-react";
import type { NavSection, OverviewData, UserRole } from "../types/gym";
import { StatusBadge } from "../components/StatusBadge";

interface OverviewViewProps {
  data: OverviewData | null;
  searchQuery: string;
  userRole: UserRole;
  onNavigate: (section: NavSection) => void;
}

function formatInr(amount: number): string {
  return `INR ${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatTodayHeading(): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());
}

function buildSparklinePoints(values: number[]): string {
  if (values.length === 0) return "0,56 320,56";
  if (values.length === 1) return "0,40 160,24 320,24";
  const max = Math.max(...values, 1);
  return values
    .map((v, i) => {
      const x = Math.round((i / (values.length - 1)) * 320);
      const y = Math.round(54 - (v / max) * 42);
      return `${x},${y}`;
    })
    .join(" ");
}

export function OverviewView({
  data,
  searchQuery,
  userRole,
  onNavigate,
}: OverviewViewProps) {
  const summary = data?.summary ?? {
    total_members: 0,
    active_members: 0,
    active_trainers: 0,
    active_plans: 0,
    total_revenue: 0,
    pending_revenue: 0,
  };

  const query = searchQuery.trim().toLowerCase();
  const payments = (data?.recent_payments ?? []).filter(
    (p) =>
      !query ||
      (p.member_name ?? "").toLowerCase().includes(query) ||
      (p.plan_name ?? "").toLowerCase().includes(query) ||
      p.reference_no.toLowerCase().includes(query),
  );

  const isTrainer = userRole === "trainer";
  const chartValues = [...(data?.recent_payments ?? [])]
    .reverse()
    .map((p) => Number(p.amount) || 0);
  const sparkPoints = buildSparklinePoints(chartValues);

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">{formatTodayHeading()}</h1>
        <p className="page-subtitle">
          {isTrainer
            ? "Coaching snapshot across your assigned members and linked plans."
            : "Live operational summary across memberships, trainers, plans, and payments."}
        </p>
      </div>

      <section className="bento-top" aria-label="Primary Summary">
        <article className="card bento-main">
          <div className="bento-card-head">
            <span className="bento-label">Collected revenue</span>
          </div>
          <p className="bento-big-value">{formatInr(summary.total_revenue)}</p>

          <div className="sparkline-wrap" aria-hidden="true">
            <svg viewBox="0 0 320 62" preserveAspectRatio="none" className="sparkline-svg">
              <defs>
                <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#65a30d" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#65a30d" stopOpacity="0" />
                </linearGradient>
              </defs>
              <polygon points={`0,62 ${sparkPoints} 320,62`} fill="url(#revFill)" />
              <polyline
                fill="none"
                stroke="#65a30d"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={sparkPoints}
              />
            </svg>
            <div className="sparkline-axis">
              <span>Earlier payments</span>
              <span>Latest</span>
            </div>
          </div>
        </article>

        <div className="bento-side-stack">
          <article className="card bento-side-card">
            <div className="bento-card-head">
              <span className="bento-label">
                {isTrainer ? "My active members" : "Active members"}
              </span>
            </div>
            <p className="bento-side-value">{summary.active_members}</p>
            <p className="kpi-hint">{summary.total_members} total registered</p>
          </article>

          <article className="card bento-side-card">
            <div className="bento-card-head">
              <span className="bento-label">Pending dues</span>
            </div>
            <p className="bento-side-value">{formatInr(summary.pending_revenue)}</p>
            <p className="kpi-hint">Awaiting clearance</p>
          </article>
        </div>
      </section>

      <section>
        <div className="section-heading-row">
          <h2 className="card-title" style={{ fontSize: "1rem" }}>
            Overview
          </h2>
        </div>

        <div className="kpi-strip">
          <div className="kpi-cell">
            <span className="kpi-label">Active trainers</span>
            <p className="kpi-value">{summary.active_trainers}</p>
            <p className="kpi-hint">Available for coaching</p>
          </div>
          <div className="kpi-cell">
            <span className="kpi-label">Subscription plans</span>
            <p className="kpi-value">{summary.active_plans}</p>
            <p className="kpi-hint">Active billing tiers</p>
          </div>
          <div className="kpi-cell">
            <span className="kpi-label">Active retention</span>
            <p className="kpi-value">
              {summary.total_members > 0
                ? `${Math.round((summary.active_members / summary.total_members) * 100)}%`
                : "0%"}
            </p>
            <p className="kpi-hint">Active out of total members</p>
          </div>
        </div>
      </section>

      <div className="overview-grid">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">Recent payments</h2>
            <button
              type="button"
              className="btn btn-plain"
              onClick={() => onNavigate("payments")}
            >
              <span>View all</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
          <div className="table-wrap">
            {payments.length === 0 ? (
              <div className="empty-state">
                <CreditCard size={22} aria-hidden="true" />
                <p style={{ margin: 0 }}>No recent payments found.</p>
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Reference</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => (
                    <tr key={payment.id}>
                      <td>
                        <div className="cell-primary">{payment.member_name}</div>
                        <div className="cell-secondary">
                          {payment.plan_name} · {payment.payment_method}
                        </div>
                      </td>
                      <td className="mono nowrap">{payment.reference_no}</td>
                      <td className="cell-primary nowrap">{formatInr(payment.amount)}</td>
                      <td className="nowrap">
                        <StatusBadge status={payment.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">Memberships by plan</h2>
            <button
              type="button"
              className="btn btn-plain"
              onClick={() => onNavigate("plans")}
            >
              <span>{isTrainer ? "View plans" : "Manage plans"}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
          <div className="table-wrap">
            {!data || data.plan_breakdown.length === 0 ? (
              <div className="empty-state">
                <Layers size={22} aria-hidden="true" />
                <p style={{ margin: 0 }}>No subscription plans configured yet.</p>
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Plan</th>
                    <th>Price</th>
                    <th>Members</th>
                  </tr>
                </thead>
                <tbody>
                  {data.plan_breakdown.map((plan) => (
                    <tr key={plan.id}>
                      <td className="cell-primary nowrap">{plan.name}</td>
                      <td className="nowrap">{formatInr(plan.price)}</td>
                      <td className="cell-primary nowrap">{plan.member_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
