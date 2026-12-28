import type { DbClient } from "../db/pool";
import {
  hashPassword,
  signAuthToken,
  verifyPassword,
  type AuthUser,
  type UserRole,
} from "../utils/auth";
import { apiError, json, mapDbError, readJsonBody } from "../utils/http";

interface UserRow {
  id: number;
  full_name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  trainer_id: number | null;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function handleLoginRoute(
  request: Request,
  db: DbClient,
  authSecret: string,
): Promise<Response> {
  if (request.method !== "POST") {
    return apiError("Method not allowed.", 405);
  }

  const body = await readJsonBody(request);
  if (!body) return apiError("Request body must be valid JSON.", 400);

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) {
    return apiError("Email and password are required.", 400);
  }

  try {
    const [row] = await db.query<UserRow>(
      `SELECT id, full_name, email, password_hash, role, trainer_id
       FROM users WHERE email = ?`,
      [email],
    );

    if (!row || !verifyPassword(password, row.password_hash)) {
      return apiError("Invalid email or password.", 401);
    }

    const user: AuthUser = {
      id: row.id,
      full_name: row.full_name,
      email: row.email,
      role: row.role,
      trainer_id: row.trainer_id ?? null,
    };

    const token = signAuthToken(user, authSecret);
    return json({ data: { token, user } });
  } catch (err) {
    return mapDbError(err);
  }
}

export async function handleProfileRoute(
  request: Request,
  db: DbClient,
  user: AuthUser,
  authSecret: string,
): Promise<Response> {
  if (request.method !== "PUT") {
    return apiError("Method not allowed.", 405);
  }

  const body = await readJsonBody(request);
  if (!body) return apiError("Request body must be valid JSON.", 400);

  const fullName = typeof body.full_name === "string" ? body.full_name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

  if (!fullName || fullName.length > 120) {
    return apiError("Full name is required and must be at most 120 characters.", 400);
  }
  if (!EMAIL_REGEX.test(email) || email.length > 150) {
    return apiError("A valid email address is required.", 400);
  }

  try {
    await db.execute(`UPDATE users SET full_name = ?, email = ? WHERE id = ?`, [
      fullName,
      email,
      user.id,
    ]);

    const nextUser: AuthUser = {
      ...user,
      full_name: fullName,
      email,
    };
    const token = signAuthToken(nextUser, authSecret);
    return json({ data: { token, user: nextUser }, message: "Profile updated." });
  } catch (err) {
    return mapDbError(err, "Another account already uses this email.");
  }
}

export async function handlePasswordRoute(
  request: Request,
  db: DbClient,
  user: AuthUser,
): Promise<Response> {
  if (request.method !== "PUT") {
    return apiError("Method not allowed.", 405);
  }

  const body = await readJsonBody(request);
  if (!body) return apiError("Request body must be valid JSON.", 400);

  const currentPassword =
    typeof body.current_password === "string" ? body.current_password : "";
  const newPassword = typeof body.new_password === "string" ? body.new_password : "";

  if (!currentPassword || newPassword.length < 6) {
    return apiError("Current password and a new password (min 6 chars) are required.", 400);
  }

  try {
    const [row] = await db.query<UserRow>(
      `SELECT id, password_hash FROM users WHERE id = ?`,
      [user.id],
    );
    if (!row || !verifyPassword(currentPassword, row.password_hash)) {
      return apiError("Current password is incorrect.", 400);
    }

    const nextHash = hashPassword(newPassword);
    await db.execute(`UPDATE users SET password_hash = ? WHERE id = ?`, [nextHash, user.id]);
    return json({ message: "Password updated." });
  } catch (err) {
    return mapDbError(err);
  }
}
