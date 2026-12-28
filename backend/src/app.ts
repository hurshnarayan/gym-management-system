import { loadEnv, type AppEnv } from "./config/env";
import { createMySqlClient, type DbClient } from "./db/pool";
import { handleLoginRoute, handlePasswordRoute, handleProfileRoute } from "./routes/auth";
import { handleMembershipsRoute } from "./routes/memberships";
import { handleOverviewRoute } from "./routes/overview";
import { handlePaymentsRoute } from "./routes/payments";
import { handlePlansRoute } from "./routes/plans";
import { handleTrainersRoute } from "./routes/trainers";
import { extractBearerToken, verifyAuthToken } from "./utils/auth";
import { apiError, CORS_HEADERS, json } from "./utils/http";

export interface AppOptions {
  env?: Partial<AppEnv>;
}

/** Builds the Fetch API request handler with optional injected database client and config. */
export function createApp(db: DbClient = createMySqlClient(), options?: AppOptions) {
  const env: AppEnv = { ...loadEnv(), ...(options?.env ?? {}) };

  return async function handleRequest(request: Request): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const segments = url.pathname.split("/").filter(Boolean);

    if (segments[0] !== "api") {
      return apiError("Route not found.", 404);
    }

    if (segments[1] === "health" && request.method === "GET") {
      try {
        await db.ping();
        return json({ status: "ok", database: "connected" });
      } catch {
        return apiError(
          "Database connection failed. Ensure DBngin MySQL is started on port 3306.",
          503,
        );
      }
    }

    if (segments[1] === "config" && request.method === "GET") {
      return json({
        data: {
          devMode: env.devMode,
          autoSyncMs: env.autoSyncMs,
          demoCredentials: env.devMode
            ? {
                admin: { email: "admin@gym.local", password: "admin123" },
                trainer: { email: "trainer@gym.local", password: "trainer123" },
              }
            : null,
        },
      });
    }

    if (segments[1] === "auth" && segments[2] === "login") {
      return handleLoginRoute(request, db, env.authSecret);
    }

    const token = extractBearerToken(request);
    const user = token ? verifyAuthToken(token, env.authSecret) : null;
    if (!user) {
      return apiError("Authentication required. Sign in at /login.", 401);
    }

    if (segments[1] === "auth" && segments[2] === "me" && request.method === "GET") {
      return json({ data: user });
    }

    if (segments[1] === "auth" && segments[2] === "profile") {
      return handleProfileRoute(request, db, user, env.authSecret);
    }

    if (segments[1] === "auth" && segments[2] === "password") {
      return handlePasswordRoute(request, db, user);
    }

    if (segments[1] === "overview" && request.method === "GET") {
      return handleOverviewRoute(db, user);
    }

    switch (segments[1]) {
      case "plans":
        return handlePlansRoute(request, url, segments, db, user);
      case "trainers":
        return handleTrainersRoute(request, url, segments, db, user);
      case "memberships":
        return handleMembershipsRoute(request, url, segments, db, user);
      case "payments":
        return handlePaymentsRoute(request, url, segments, db, user);
      default:
        return apiError("Endpoint not found.", 404);
    }
  };
}
