import { describe, expect, test } from "bun:test";
import { createApp } from "../src/app";
import type { DbClient, QueryResult } from "../src/db/pool";
import { signAuthToken } from "../src/utils/auth";

const TEST_SECRET = "test-secret";

function adminAuthHeader(): Record<string, string> {
  const token = signAuthToken(
    {
      id: 1,
      full_name: "Harsh Narayan",
      email: "admin@gym.local",
      role: "admin",
      trainer_id: null,
    },
    TEST_SECRET,
  );
  return { Authorization: `Bearer ${token}` };
}

function trainerAuthHeader(): Record<string, string> {
  const token = signAuthToken(
    {
      id: 2,
      full_name: "Arjun Mehta",
      email: "trainer@gym.local",
      role: "trainer",
      trainer_id: 1,
    },
    TEST_SECRET,
  );
  return { Authorization: `Bearer ${token}` };
}

function createMockDb(options?: {
  onQuery?: (sql: string, params: unknown[]) => unknown[];
  onExecute?: (sql: string, params: unknown[]) => QueryResult;
  pingResult?: boolean;
}): DbClient {
  return {
    async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
      if (options?.onQuery) {
        return options.onQuery(sql, params) as T[];
      }
      return [];
    },
    async execute(sql: string, params: unknown[] = []): Promise<QueryResult> {
      if (options?.onExecute) {
        return options.onExecute(sql, params);
      }
      return { affectedRows: 1, insertId: 1 };
    },
    async ping(): Promise<boolean> {
      if (options?.pingResult === false) {
        throw new Error("Connection refused");
      }
      return true;
    },
  };
}

describe("REST API routes", () => {
  test("GET /api/health reports connected when DB ping succeeds", async () => {
    const app = createApp(createMockDb(), { env: { authSecret: TEST_SECRET } });
    const res = await app(new Request("http://localhost/api/health"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ status: "ok", database: "connected" });
  });

  test("GET /api/health returns 503 when DB ping fails", async () => {
    const app = createApp(createMockDb({ pingResult: false }), { env: { authSecret: TEST_SECRET } });
    const res = await app(new Request("http://localhost/api/health"));
    expect(res.status).toBe(503);
  });

  test("GET /api/config hides demo credentials when devMode is false", async () => {
    const devApp = createApp(createMockDb(), { env: { devMode: true, authSecret: TEST_SECRET } });
    const devRes = await devApp(new Request("http://localhost/api/config"));
    const devBody = await devRes.json();
    expect(devBody.data.devMode).toBe(true);
    expect(devBody.data.demoCredentials.admin.email).toBe("admin@gym.local");

    const prodApp = createApp(createMockDb(), { env: { devMode: false, authSecret: TEST_SECRET } });
    const prodRes = await prodApp(new Request("http://localhost/api/config"));
    const prodBody = await prodRes.json();
    expect(prodBody.data.devMode).toBe(false);
    expect(prodBody.data.demoCredentials).toBeNull();
  });

  test("POST /api/auth/login authenticates valid user and rejects bad password", async () => {
    const app = createApp(
      createMockDb({
        onQuery: () => [
          {
            id: 1,
            full_name: "Harsh Narayan",
            email: "admin@gym.local",
            password_hash:
              "sha256:gym_salt_admin_2026:9f461e78f06cff1b0f47bba631949ff19540a29a22761f47b9a89effe29cd01c",
            role: "admin",
            trainer_id: null,
          },
        ],
      }),
      { env: { authSecret: TEST_SECRET } },
    );

    const badRes = await app(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "admin@gym.local", password: "wrong" }),
      }),
    );
    expect(badRes.status).toBe(401);

    const okRes = await app(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "admin@gym.local", password: "admin123" }),
      }),
    );
    expect(okRes.status).toBe(200);
    const okBody = await okRes.json();
    expect(okBody.data.user.role).toBe("admin");
    expect(typeof okBody.data.token).toBe("string");
  });

  test("Requires authentication on protected endpoints and enforces trainer RBAC", async () => {
    const app = createApp(createMockDb(), { env: { authSecret: TEST_SECRET } });

    const unauth = await app(new Request("http://localhost/api/memberships"));
    expect(unauth.status).toBe(401);

    const trainerPostTrainer = await app(
      new Request("http://localhost/api/trainers", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...trainerAuthHeader() },
        body: JSON.stringify({
          full_name: "New Coach",
          specialty: "HIIT",
          phone: "+91 90000 00000",
          email: "coach@gym.in",
          status: "Active",
        }),
      }),
    );
    expect(trainerPostTrainer.status).toBe(403);
  });

  test("POST /api/plans validates input and returns 201 on valid creation", async () => {
    const app = createApp(
      createMockDb({
        onExecute: () => ({ affectedRows: 1, insertId: 10 }),
        onQuery: () => [
          {
            id: 10,
            name: "Annual Elite",
            duration_months: 12,
            price: 12999,
            description: "Full access",
            is_active: 1,
          },
        ],
      }),
      { env: { authSecret: TEST_SECRET } },
    );

    const invalidRes = await app(
      new Request("http://localhost/api/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...adminAuthHeader() },
        body: JSON.stringify({ name: "", duration_months: 0, price: -1 }),
      }),
    );
    expect(invalidRes.status).toBe(400);

    const validRes = await app(
      new Request("http://localhost/api/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...adminAuthHeader() },
        body: JSON.stringify({
          name: "Annual Elite",
          duration_months: 12,
          price: 12999,
          description: "Full access",
          is_active: true,
        }),
      }),
    );
    expect(validRes.status).toBe(201);
    const body = await validRes.json();
    expect(body.data.id).toBe(10);
  });

  test("POST /api/memberships computes end_date from plan duration", async () => {
    let insertedParams: unknown[] = [];
    const app = createApp(
      createMockDb({
        onQuery: (sql) => {
          if (sql.includes("FROM subscription_plans WHERE id = ?")) {
            return [{ id: 2, duration_months: 3 }];
          }
          if (sql.includes("FROM trainers WHERE id = ?")) {
            return [{ id: 1 }];
          }
          return [
            {
              id: 7,
              member_name: "Harsh Narayan",
              start_date: "2026-09-01",
              end_date: "2026-12-01",
              status: "Active",
            },
          ];
        },
        onExecute: (_sql, params) => {
          insertedParams = params;
          return { affectedRows: 1, insertId: 7 };
        },
      }),
      { env: { authSecret: TEST_SECRET } },
    );

    const res = await app(
      new Request("http://localhost/api/memberships", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...adminAuthHeader() },
        body: JSON.stringify({
          member_name: "Harsh Narayan",
          email: "harsh@bmsit.in",
          phone: "+91 99001 10001",
          plan_id: 2,
          trainer_id: 1,
          start_date: "2026-09-01",
          status: "Active",
        }),
      }),
    );

    expect(res.status).toBe(201);
    expect(insertedParams[6]).toBe("2026-12-01");
  });

  test("DELETE /api/plans/:id maps MySQL FK constraint to 409 Conflict", async () => {
    const app = createApp(
      createMockDb({
        onExecute: () => {
          const err = new Error("FK constraint") as Error & { code?: string; errno?: number };
          err.code = "ER_ROW_IS_REFERENCED_2";
          err.errno = 1451;
          throw err;
        },
      }),
      { env: { authSecret: TEST_SECRET } },
    );

    const res = await app(
      new Request("http://localhost/api/plans/1", { method: "DELETE", headers: adminAuthHeader() }),
    );
    expect(res.status).toBe(409);
  });

  test("Rejects non-numeric IDs with 400", async () => {
    const app = createApp(createMockDb(), { env: { authSecret: TEST_SECRET } });
    const res = await app(
      new Request("http://localhost/api/trainers/abc", {
        method: "DELETE",
        headers: adminAuthHeader(),
      }),
    );
    expect(res.status).toBe(400);
  });

  test("PUT /api/auth/profile and /api/auth/password update user securely", async () => {
    const app = createApp(
      createMockDb({
        onQuery: () => [
          {
            id: 1,
            password_hash:
              "sha256:gym_salt_admin_2026:9f461e78f06cff1b0f47bba631949ff19540a29a22761f47b9a89effe29cd01c",
          },
        ],
      }),
      { env: { authSecret: TEST_SECRET } },
    );

    const profileRes = await app(
      new Request("http://localhost/api/auth/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...adminAuthHeader() },
        body: JSON.stringify({ full_name: "Harsh N", email: "harsh@gym.local" }),
      }),
    );
    expect(profileRes.status).toBe(200);

    const badPassRes = await app(
      new Request("http://localhost/api/auth/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...adminAuthHeader() },
        body: JSON.stringify({ current_password: "wrong", new_password: "newpassword123" }),
      }),
    );
    expect(badPassRes.status).toBe(400);

    const okPassRes = await app(
      new Request("http://localhost/api/auth/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...adminAuthHeader() },
        body: JSON.stringify({ current_password: "admin123", new_password: "newpassword123" }),
      }),
    );
    expect(okPassRes.status).toBe(200);
  });
});
