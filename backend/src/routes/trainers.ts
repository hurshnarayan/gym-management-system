import type { DbClient } from "../db/pool";
import type { AuthUser } from "../utils/auth";
import { apiError, json, mapDbError, parsePositiveId, readJsonBody } from "../utils/http";
import { validateTrainerInput } from "../utils/validation";

export async function handleTrainersRoute(
  request: Request,
  url: URL,
  segments: string[],
  db: DbClient,
  user: AuthUser,
): Promise<Response> {
  const id = segments[2] ? parsePositiveId(segments[2]) : null;
  if (segments[2] && id === null) {
    return apiError("Invalid trainer ID.", 400);
  }

  try {
    if (request.method === "GET" && segments.length === 2) {
      const search = (url.searchParams.get("search") ?? "").trim();
      const status = (url.searchParams.get("status") ?? "").trim();
      const rows = await db.query(
        `SELECT t.id, t.full_name, t.specialty, t.phone, t.email, t.status, t.created_at,
                COUNT(m.id) AS assigned_members
         FROM trainers t
         LEFT JOIN memberships m ON m.trainer_id = t.id
         WHERE (? = '' OR t.full_name LIKE ? OR t.specialty LIKE ? OR t.email LIKE ?)
           AND (? = '' OR t.status = ?)
         GROUP BY t.id
         ORDER BY t.full_name ASC`,
        [search, `%${search}%`, `%${search}%`, `%${search}%`, status, status],
      );
      return json({ data: rows });
    }

    if (user.role !== "admin") {
      return apiError("Only admins can add, edit, or remove trainers.", 403);
    }

    if (request.method === "POST" && segments.length === 2) {
      const body = await readJsonBody(request);
      if (!body) return apiError("Request body must be valid JSON.", 400);
      const parsed = validateTrainerInput(body);
      if (!parsed.ok) return apiError(parsed.errors[0], 400, parsed.errors);

      const { full_name, specialty, phone, email, status } = parsed.data;
      const result = await db.execute(
        `INSERT INTO trainers (full_name, specialty, phone, email, status)
         VALUES (?, ?, ?, ?, ?)`,
        [full_name, specialty, phone, email, status],
      );
      const [created] = await db.query(
        `SELECT id, full_name, specialty, phone, email, status, created_at
         FROM trainers WHERE id = ?`,
        [result.insertId],
      );
      return json({ data: created, message: "Trainer added." }, 201);
    }

    if (request.method === "PUT" && segments.length === 3 && id !== null) {
      const body = await readJsonBody(request);
      if (!body) return apiError("Request body must be valid JSON.", 400);
      const parsed = validateTrainerInput(body);
      if (!parsed.ok) return apiError(parsed.errors[0], 400, parsed.errors);

      const { full_name, specialty, phone, email, status } = parsed.data;
      const result = await db.execute(
        `UPDATE trainers
         SET full_name = ?, specialty = ?, phone = ?, email = ?, status = ?
         WHERE id = ?`,
        [full_name, specialty, phone, email, status, id],
      );
      if (result.affectedRows === 0) return apiError("Trainer not found.", 404);
      const [updated] = await db.query(
        `SELECT id, full_name, specialty, phone, email, status, created_at
         FROM trainers WHERE id = ?`,
        [id],
      );
      return json({ data: updated, message: "Trainer updated." });
    }

    if (request.method === "DELETE" && segments.length === 3 && id !== null) {
      const result = await db.execute(`DELETE FROM trainers WHERE id = ?`, [id]);
      if (result.affectedRows === 0) return apiError("Trainer not found.", 404);
      return json({ message: "Trainer removed." });
    }

    return apiError("Method not allowed.", 405);
  } catch (err) {
    return mapDbError(err, "A trainer with this email already exists.");
  }
}
