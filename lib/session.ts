import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const COOKIE = "shadow_flame_admin";

function signature(value: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not configured");
  return createHmac("sha256", secret).update(value).digest("hex");
}

export function createToken() {
  const value = `admin:${Date.now() + 7 * 24 * 60 * 60 * 1000}`;
  return `${value}.${signature(value)}`;
}

export function validToken(token?: string) {
  if (!token) return false;
  const split = token.lastIndexOf(".");
  if (split < 0) return false;
  const value = token.slice(0, split);
  const supplied = token.slice(split + 1);
  const expected = signature(value);
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  const expiry = Number(value.split(":")[1]);
  return value.startsWith("admin:") && Number.isFinite(expiry) && expiry > Date.now();
}

export async function isAdmin() {
  const jar = cookies();
  return validToken(jar.get(COOKIE)?.value);
}

export const sessionCookieName = COOKIE;
