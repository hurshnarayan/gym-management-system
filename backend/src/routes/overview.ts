import type { DbClient } from "../db/pool";
import type { AuthUser } from "../utils/auth";
import { json, mapDbError } from "../utils/http";

export async function handleOverviewRoute(db: DbClient, user: AuthUser): Promise<Response> {
  try {
    if (user.role === "trainer") {
      const trainerId = user.trainer_id ?? -1;
      const [summary] = await db.query<{
        total_members: number;
        active_members: number;
        active_trainers: number;
        active_plans: number;
        total_revenue: number;
        pending_revenue: number;
      }>(
        `SELECT
          (SELECT COUNT(*) FROM memberships WHERE trainer_id = ?) AS total_members,
          (SELECT COUNT(*) FROM memberships WHERE trainer_id = ? AND status = 'Active') AS active_members,
          (SELECT COUNT(*) FROM trainers WHERE status = 'Active') AS active_trainers,
          (SELECT COUNT(*) FROM subscription_plans WHERE is_active = TRUE) AS active_plans,
          (SELECT COALESCE(SUM(pay.amount), 0)
           FROM payments pay
           INNER JOIN memberships m ON m.id = pay.membership_id
           WHERE m.trainer_id = ? AND pay.status = 'Paid') AS total_revenue,
          (SELECT COALESCE(SUM(pay.amount), 0)
           FROM payments pay
           INNER JOIN memberships m ON m.id = pay.membership_id
           WHERE m.trainer_id = ? AND pay.status = 'Pending') AS pending_revenue`,
        [trainerId, trainerId, trainerId, trainerId],
      );

      const recentPayments = await db.query(
        `SELECT pay.id, pay.amount, pay.payment_date, pay.payment_method, pay.status, pay.reference_no,
                m.member_name, p.name AS plan_name
         FROM payments pay
         INNER JOIN memberships m ON m.id = pay.membership_id
         INNER JOIN subscription_plans p ON p.id = pay.plan_id
         WHERE m.trainer_id = ?
         ORDER BY pay.payment_date DESC, pay.id DESC
         LIMIT 5`,
        [trainerId],
      );

      const planBreakdown = await db.query(
        `SELECT p.id, p.name, p.price, COUNT(m.id) AS member_count
         FROM subscription_plans p
         LEFT JOIN memberships m ON m.plan_id = p.id AND m.trainer_id = ?
         GROUP BY p.id
         ORDER BY member_count DESC, p.price ASC`,
        [trainerId],
      );

      return json({
        data: {
          summary: summary ?? {
            total_members: 0,
            active_members: 0,
            active_trainers: 0,
            active_plans: 0,
            total_revenue: 0,
            pending_revenue: 0,
          },
          recent_payments: recentPayments,
          plan_breakdown: planBreakdown,
        },
      });
    }

    const [summary] = await db.query<{
      total_members: number;
      active_members: number;
      active_trainers: number;
      active_plans: number;
      total_revenue: number;
      pending_revenue: number;
    }>(`
      SELECT
        (SELECT COUNT(*) FROM memberships) AS total_members,
        (SELECT COUNT(*) FROM memberships WHERE status = 'Active') AS active_members,
        (SELECT COUNT(*) FROM trainers WHERE status = 'Active') AS active_trainers,
        (SELECT COUNT(*) FROM subscription_plans WHERE is_active = TRUE) AS active_plans,
        (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status = 'Paid') AS total_revenue,
        (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status = 'Pending') AS pending_revenue
    `);

    const recentPayments = await db.query(
      `SELECT pay.id, pay.amount, pay.payment_date, pay.payment_method, pay.status, pay.reference_no,
              m.member_name, p.name AS plan_name
       FROM payments pay
       INNER JOIN memberships m ON m.id = pay.membership_id
       INNER JOIN subscription_plans p ON p.id = pay.plan_id
       ORDER BY pay.payment_date DESC, pay.id DESC
       LIMIT 5`,
    );

    const planBreakdown = await db.query(
      `SELECT p.id, p.name, p.price, COUNT(m.id) AS member_count
       FROM subscription_plans p
       LEFT JOIN memberships m ON m.plan_id = p.id
       GROUP BY p.id
       ORDER BY member_count DESC, p.price ASC`,
    );

    return json({
      data: {
        summary: summary ?? {
          total_members: 0,
          active_members: 0,
          active_trainers: 0,
          active_plans: 0,
          total_revenue: 0,
          pending_revenue: 0,
        },
        recent_payments: recentPayments,
        plan_breakdown: planBreakdown,
      },
    });
  } catch (err) {
    return mapDbError(err);
  }
}
