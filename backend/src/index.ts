import { createApp } from "./app";
import { loadEnv } from "./config/env";

const env = loadEnv();
const handleRequest = createApp();

const server = Bun.serve({
  port: env.apiPort,
  fetch: handleRequest,
});

console.log(`Gym Management API listening on http://localhost:${server.port}`);
