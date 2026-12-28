import type { DbClient } from "../db/pool";
import type { AuthUser } from "../utils/auth";
import { apiError, json, mapDbError, parsePositiveId, readJsonBody } from "../utils/http";
import { validatePaymentInput } from "../utils/validation";

export async function handlePaymentsRoute(
  request: Request,
  url: URL,
  segments: string[],
  db: DbClient,
  user: AuthUser,
): Promise<Response> {
  const id = segments[2] ? parsePositiveId(segments[2]) : null;
  if (segments[2] && id === null) {
    return apiError("Invalid payment ID.", 400);
  }

  try {
    if (request.method === "GET" && segments.length === 2) {
      const search = (url.searchParams.get("search") ?? "").trim();
      const status = (url.searchParams.get("status") ?? "").trim();
      const scopedTrainerId = user.role === "trainer" ? (user.trainer_id ?? -1) : null;
      const rows = await db.query(
        `SELECT pay.id, pay.membership_id, pay.plan_id, pay.amount, pay.payment_date,
                pay.payment_method, pay.status, pay.reference_no, pay.created_at,
                m.member_name, p.name AS plan_name
         FROM payments pay
         INNER JOIN memberships m ON m.id = pay.membership_id
         INNER JOIN subscription_plans p ON p.id = pay.plan_id
         WHERE (? = '' OR m.member_name LIKE ? OR p.name LIKE ? OR pay.reference_no LIKE ?)
           AND (? = '' OR pay.status = ?)
           AND (? IS NULL OR m.trainer_id = ?)
         ORDER BY pay.payment_date DESC, pay.id DESC`,
        [
          search,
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

    if (user.role !== "admin") {
      return apiError("Only admins can record, edit, or delete payment records.", 403);
    }

    if (request.method === "POST" && segments.length === 2) {
      const body = await readJsonBody(request);
      if (!body) return apiError("Request body must be valid JSON.", 400);
      const parsed = validatePaymentInput(body);
      if (!parsed.ok) return apiError(parsed.errors[0], 400, parsed.errors);

      const input = parsed.data;
      const [member] = await db.query(`SELECT id FROM memberships WHERE id = ?`, [
        input.membership_id,
      ]);
      if (!member) return apiError("Selected membership does not exist.", 400);

      const [plan] = await db.query(`SELECT id FROM subscription_plans WHERE id = ?`, [
        input.plan_id,
      ]);
      if (!plan) return apiError("Selected subscription plan does not exist.", 400);

      const result = await db.execute(
        `INSERT INTO payments (membership_id, plan_id, amount, payment_date, payment_method, status, reference_no)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          input.membership_id,
          input.plan_id,
          input.amount,
          input.payment_date,
          input.payment_method,
          input.status,
          input.reference_no,
        ],
      );

      const [created] = await db.query(
        `SELECT pay.id, pay.membership_id, pay.plan_id, pay.amount, pay.payment_date,
                pay.payment_method, pay.status, pay.reference_no, pay.created_at,
                m.member_name, p.name AS plan_name
         FROM payments pay
         INNER JOIN memberships m ON m.id = pay.membership_id
         INNER JOIN subscription_plans p ON p.id = pay.plan_id
         WHERE pay.id = ?`,
        [result.insertId],
      );
      return json({ data: created, message: "Payment recorded." }, 201);
    }

    if (request.method === "PUT" && segments.length === 3 && id !== null) {
      const body = await readJsonBody(request);
      if (!body) return apiError("Request body must be valid JSON.", 400);
      const parsed = validatePaymentInput(body);
      if (!parsed.ok) return apiError(parsed.errors[0], 400, parsed.errors);

      const input = parsed.data;
      const result = await db.execute(
        `UPDATE payments
         SET membership_id = ?, plan_id = ?, amount = ?, payment_date = ?,
             payment_method = ?, status = ?, reference_no = ?
         WHERE id = ?`,
        [
          input.membership_id,
          input.plan_id,
          input.amount,
          input.payment_date,
          input.payment_method,
          input.status,
          input.reference_no,
          id,
        ],
      );
      if (result.affectedRows === 0) return apiError("Payment record not found.", 404);

      const [updated] = await db.query(
        `SELECT pay.id, pay.membership_id, pay.plan_id, pay.amount, pay.payment_date,
                pay.payment_method, pay.status, pay.reference_no, pay.created_at,
                m.member_name, p.name AS plan_name
         FROM payments pay
         INNER JOIN memberships m ON m.id = pay.membership_id
         INNER JOIN subscription_plans p ON p.id = pay.plan_id
         WHERE pay.id = ?`,
        [id],
      );
      return json({ data: updated, message: "Payment record updated." });
    }

    if (request.method === "DELETE" && segments.length === 3 && id !== null) {
      const result = await db.execute(`DELETE FROM payments WHERE id = ?`, [id]);
      if (result.affectedRows === 0) return apiError("Payment record not found.", 404);
      return json({ message: "Payment record deleted." });
    }

    return apiError("Method not allowed.", 405);
  } catch (err) {
    return mapDbError(err, "A payment with this reference number already exists.");
  }
}
