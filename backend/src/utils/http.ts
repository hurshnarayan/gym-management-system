export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...CORS_HEADERS,
    },
  });
}

export function apiError(message: string, status: number, details?: string[]): Response {
  return json(
    details && details.length > 0 ? { error: message, details } : { error: message },
    status,
  );
}

/** Parses and validates a positive integer route identifier. */
export function parsePositiveId(rawId: string): number | null {
  if (!/^\d+$/.test(rawId)) return null;
  const parsed = Number(rawId);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

/** Safely parses a JSON request body into a plain object. */
export async function readJsonBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const parsed: unknown = await request.json();
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

interface MySqlErrorLike {
  code?: string;
  errno?: number;
  message?: string;
}

/** Maps MySQL integrity and connectivity errors to clean HTTP status codes. */
export function mapDbError(err: unknown, contextMessage?: string): Response {
  const dbErr = err as MySqlErrorLike;
  if (dbErr?.code === "ER_DUP_ENTRY" || dbErr?.errno === 1062) {
    return apiError(contextMessage ?? "A record with this unique value already exists.", 409);
  }
  if (dbErr?.code === "ER_ROW_IS_REFERENCED_2" || dbErr?.errno === 1451) {
    return apiError(
      contextMessage ?? "Cannot delete this record because other records depend on it.",
      409,
    );
  }
  if (dbErr?.code === "ER_NO_REFERENCED_ROW_2" || dbErr?.errno === 1452) {
    return apiError("Referenced record does not exist.", 400);
  }
  if (dbErr?.code === "ECONNREFUSED") {
    return apiError(
      "Cannot connect to MySQL on 127.0.0.1:3306. Start MySQL in DBngin and initialize the database.",
      503,
    );
  }
  console.error("Unexpected database error:", err);
  return apiError("Internal server error.", 500);
}
