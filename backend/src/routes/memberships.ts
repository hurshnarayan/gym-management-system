import type { DbClient } from "../db/pool";
import type { AuthUser } from "../utils/auth";
import { apiError, json, mapDbError, parsePositiveId, readJsonBody } from "../utils/http";
import { addMonthsToIsoDate, validateMembershipInput } from "../utils/validation";

interface PlanDurationRow {
  id: number;
  duration_months: number;
}

export async function handleMembershipsRoute(
  request: Request,
  url: URL,
  segments: string[],
  db: DbClient,
  user: AuthUser,
): Promise<Response> {
  const id = segments[2] ? parsePositiveId(segments[2]) : null;
  if (segments[2] && id === null) {
    return apiError("Invalid membership ID.", 400);
  }

  try {
    if (request.method === "GET" && segments.length === 2) {
      const search = (url.searchParams.get("search") ?? "").trim();
      const status = (url.searchParams.get("status") ?? "").trim();
      const scopedTrainerId = user.role === "trainer" ? (user.trainer_id ?? -1) : null;
      const rows = await db.query(
        `SELECT m.id, m.member_name, m.email, m.phone, m.plan_id, m.trainer_id,
                m.start_date, m.end_date, m.status, m.created_at,
                p.name AS plan_name, p.price AS plan_price, p.duration_months,
                t.full_name AS trainer_name
         FROM memberships m
         INNER JOIN subscription_plans p ON p.id = m.plan_id
         LEFT JOIN trainers t ON t.id = m.trainer_id
         WHERE (? = '' OR m.member_name LIKE ? OR m.email LIKE ? OR m.phone LIKE ? OR p.name LIKE ?)
           AND (? = '' OR m.status = ?)
           AND (? IS NULL OR m.trainer_id = ?)
         ORDER BY m.id DESC`,
        [
          search,
          `%${search}%`,
          `%${search}%`,
          `%${search}%`,
          `%${search}%`,
          status,
          status,
          scopedTrainerId,
          scopedTrainerId,
        ],
      );
      return json({ data: rows });
    }

    if (request.method === "POST" && segments.length === 2) {
      if (user.role !== "admin") {
        return apiError("Only admins can enroll new memberships.", 403);
      }

      const body = await readJsonBody(request);
      if (!body) return apiError("Request body must be valid JSON.", 400);
      const parsed = validateMembershipInput(body);
      if (!parsed.ok) return apiError(parsed.errors[0], 400, parsed.errors);

      const input = parsed.data;
      const [plan] = await db.query<PlanDurationRow>(
        `SELECT id, duration_months FROM subscription_plans WHERE id = ?`,
        [input.plan_id],
      );
      if (!plan) return apiError("Selected subscription plan does not exist.", 400);

      if (input.trainer_id !== null) {
        const [trainer] = await db.query(`SELECT id FROM trainers WHERE id = ?`, [input.trainer_id]);
        if (!trainer) return apiError("Selected trainer does not exist.", 400);
      }

      const endDate = input.end_date ?? addMonthsToIsoDate(input.start_date, plan.duration_months);
      const result = await db.execute(
        `INSERT INTO memberships (member_name, email, phone, plan_id, trainer_id, start_date, end_date, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          input.member_name,
          input.email,
          input.phone,
          input.plan_id,
          input.trainer_id,
          input.start_date,
          endDate,
          input.status,
        ],
      );

      const [created] = await db.query(
        `SELECT m.id, m.member_name, m.email, m.phone, m.plan_id, m.trainer_id,
                m.start_date, m.end_date, m.status, m.created_at,
                p.name AS plan_name, p.price AS plan_price, t.full_name AS trainer_name
         FROM memberships m
         INNER JOIN subscription_plans p ON p.id = m.plan_id
         LEFT JOIN trainers t ON t.id = m.trainer_id
         WHERE m.id = ?`,
        [result.insertId],
      );
      return json({ data: created, message: "Membership created." }, 201);
    }

    if (request.method === "PUT" && segments.length === 3 && id !== null) {
      if (user.role === "trainer") {
        const [existing] = await db.query<{ trainer_id: number | null }>(
          `SELECT trainer_id FROM memberships WHERE id = ?`,
          [id],
        );
        if (!existing) return apiError("Membership not found.", 404);
        if (existing.trainer_id !== user.trainer_id) {
          return apiError("Trainers can only update members assigned to them.", 403);
        }
      }

      const body = await readJsonBody(request);
      if (!body) return apiError("Request body must be valid JSON.", 400);
      const parsed = validateMembershipInput(body);
      if (!parsed.ok) return apiError(parsed.errors[0], 400, parsed.errors);

      const input = parsed.data;
      const [plan] = await db.query<PlanDurationRow>(
        `SELECT id, duration_months FROM subscription_plans WHERE id = ?`,
        [input.plan_id],
      );
      if (!plan) return apiError("Selected subscription plan does not exist.", 400);

      if (input.trainer_id !== null) {
        const [trainer] = await db.query(`SELECT id FROM trainers WHERE id = ?`, [input.trainer_id]);
        if (!trainer) return apiError("Selected trainer does not exist.", 400);
      }

      const endDate = input.end_date ?? addMonthsToIsoDate(input.start_date, plan.duration_months);
      const result = await db.execute(
        `UPDATE memberships
         SET member_name = ?, email = ?, phone = ?, plan_id = ?, trainer_id = ?,
             start_date = ?, end_date = ?, status = ?
         WHERE id = ?`,
        [
          input.member_name,
          input.email,
          input.phone,
          input.plan_id,
          user.role === "trainer" ? user.trainer_id : input.trainer_id,
          input.start_date,
          endDate,
          input.status,
          id,
        ],
      );
      if (result.affectedRows === 0) return apiError("Membership not found.", 404);

      const [updated] = await db.query(
        `SELECT m.id, m.member_name, m.email, m.phone, m.plan_id, m.trainer_id,
                m.start_date, m.end_date, m.status, m.created_at,
                p.name AS plan_name, p.price AS plan_price, t.full_name AS trainer_name
         FROM memberships m
         INNER JOIN subscription_plans p ON p.id = m.plan_id
         LEFT JOIN trainers t ON t.id = m.trainer_id
         WHERE m.id = ?`,
        [id],
      );
      return json({ data: updated, message: "Membership updated." });
    }

    if (request.method === "DELETE" && segments.length === 3 && id !== null) {
      if (user.role !== "admin") {
        return apiError("Only admins can delete memberships.", 403);
      }
      const result = await db.execute(`DELETE FROM memberships WHERE id = ?`, [id]);
      if (result.affectedRows === 0) return apiError("Membership not found.", 404);
      return json({ message: "Membership deleted." });
    }

    return apiError("Method not allowed.", 405);
  } catch (err) {
    return mapDbError(
      err,
      "Cannot complete request due to duplicate email or linked payment records.",
    );
  }
}
