export interface AppEnv {
  dbHost: string;
  dbPort: number;
  dbUser: string;
  dbPassword: string;
  dbName: string;
  apiPort: number;
  devMode: boolean;
  authSecret: string;
  autoSyncMs: number;
}

/** Loads runtime environment variables with local DBngin MySQL defaults. */
export function loadEnv(): AppEnv {
  const rawDevMode = (process.env.DEV_MODE ?? "true").trim().toLowerCase();
  const parsedSync = Number(process.env.AUTO_SYNC_MS ?? "30000");

  return {
    dbHost: process.env.DB_HOST ?? "127.0.0.1",
    dbPort: Number(process.env.DB_PORT ?? "3306"),
    dbUser: process.env.DB_USER ?? "root",
    dbPassword: process.env.DB_PASSWORD ?? "",
    dbName: process.env.DB_NAME ?? "gym_management",
    apiPort: Number(process.env.API_PORT ?? "3001"),
    devMode: rawDevMode !== "false" && rawDevMode !== "0" && rawDevMode !== "off",
    authSecret: process.env.AUTH_SECRET ?? "gym-local-dev-secret",
    autoSyncMs: Number.isFinite(parsedSync) && parsedSync >= 5000 ? parsedSync : 30000,
  };
}
