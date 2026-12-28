import type { DbClient } from "../db/pool";
import type { AuthUser } from "../utils/auth";
import { apiError, json, mapDbError, parsePositiveId, readJsonBody } from "../utils/http";
import { validatePlanInput } from "../utils/validation";

export async function handlePlansRoute(
  request: Request,
  url: URL,
  segments: string[],
  db: DbClient,
  user: AuthUser,
): Promise<Response> {
  const id = segments[2] ? parsePositiveId(segments[2]) : null;
  if (segments[2] && id === null) {
    return apiError("Invalid plan ID.", 400);
  }

  try {
    if (request.method === "GET" && segments.length === 2) {
      const search = (url.searchParams.get("search") ?? "").trim();
      const rows = await db.query(
        `SELECT p.id, p.name, p.duration_months, p.price, p.description, p.is_active, p.created_at,
                COUNT(m.id) AS member_count
         FROM subscription_plans p
         LEFT JOIN memberships m ON m.plan_id = p.id
         WHERE (? = '' OR p.name LIKE ? OR p.description LIKE ?)
         GROUP BY p.id
         ORDER BY p.duration_months ASC, p.id ASC`,
        [search, `%${search}%`, `%${search}%`],
      );
      return json({ data: rows });
    }

    if (user.role !== "admin") {
      return apiError("Only admins can create, update, or delete subscription plans.", 403);
    }

    if (request.method === "POST" && segments.length === 2) {
      const body = await readJsonBody(request);
      if (!body) return apiError("Request body must be valid JSON.", 400);
      const parsed = validatePlanInput(body);
      if (!parsed.ok) return apiError(parsed.errors[0], 400, parsed.errors);

      const { name, duration_months, price, description, is_active } = parsed.data;
      const result = await db.execute(
        `INSERT INTO subscription_plans (name, duration_months, price, description, is_active)
         VALUES (?, ?, ?, ?, ?)`,
        [name, duration_months, price, description, is_active],
      );
      const [created] = await db.query(
        `SELECT id, name, duration_months, price, description, is_active, created_at
         FROM subscription_plans WHERE id = ?`,
        [result.insertId],
      );
      return json({ data: created, message: "Subscription plan created." }, 201);
    }

    if (request.method === "PUT" && segments.length === 3 && id !== null) {
      const body = await readJsonBody(request);
      if (!body) return apiError("Request body must be valid JSON.", 400);
      const parsed = validatePlanInput(body);
      if (!parsed.ok) return apiError(parsed.errors[0], 400, parsed.errors);

      const { name, duration_months, price, description, is_active } = parsed.data;
      const result = await db.execute(
        `UPDATE subscription_plans
         SET name = ?, duration_months = ?, price = ?, description = ?, is_active = ?
         WHERE id = ?`,
        [name, duration_months, price, description, is_active, id],
      );
      if (result.affectedRows === 0) return apiError("Subscription plan not found.", 404);
      const [updated] = await db.query(
        `SELECT id, name, duration_months, price, description, is_active, created_at
         FROM subscription_plans WHERE id = ?`,
        [id],
      );
      return json({ data: updated, message: "Subscription plan updated." });
    }

    if (request.method === "DELETE" && segments.length === 3 && id !== null) {
      const result = await db.execute(`DELETE FROM subscription_plans WHERE id = ?`, [id]);
      if (result.affectedRows === 0) return apiError("Subscription plan not found.", 404);
      return json({ message: "Subscription plan deleted." });
    }

    return apiError("Method not allowed.", 405);
  } catch (err) {
    return mapDbError(
      err,
      "Cannot modify or delete this subscription plan because memberships or payments reference it.",
    );
  }
}
