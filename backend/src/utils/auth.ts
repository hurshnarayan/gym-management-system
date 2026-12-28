import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export type UserRole = "admin" | "trainer";

export interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
  trainer_id: number | null;
}

interface TokenPayload extends AuthUser {
  exp: number;
}

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24;

export function hashPassword(password: string): string {
  const salt = randomBytes(12).toString("hex");
  const hex = createHash("sha256").update(`${salt}:${password}`).digest("hex");
  return `sha256:${salt}:${hex}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "sha256") return false;
  const [, salt, expectedHex] = parts;
  const actualHex = createHash("sha256").update(`${salt}:${password}`).digest("hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");
  const actualBuf = Buffer.from(actualHex, "hex");
  if (expectedBuf.length !== actualBuf.length) return false;
  return timingSafeEqual(expectedBuf, actualBuf);
}

export function signAuthToken(user: AuthUser, secret: string): string {
  const payload: TokenPayload = {
    ...user,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyAuthToken(token: string, secret: string): AuthUser | null {
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return null;
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expectedSig = createHmac("sha256", secret).update(encoded).digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as TokenPayload;
    if (!parsed || typeof parsed.id !== "number" || parsed.exp < Date.now()) {
      return null;
    }
    return {
      id: parsed.id,
      full_name: parsed.full_name,
      email: parsed.email,
      role: parsed.role,
      trainer_id: parsed.trainer_id ?? null,
    };
  } catch {
    return null;
  }
}

export function extractBearerToken(request: Request): string | null {
  const header = request.headers.get("Authorization") ?? "";
  if (!header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  return token || null;
}
