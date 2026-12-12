import { SignJWT, jwtVerify } from "jose";
import type { Context } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import type { Env } from "./env";

const COOKIE = "sid";
const key = (s: string) => new TextEncoder().encode(s);
const secure = (env: Env) => env.APP_URL.startsWith("https://");

export async function startSession(c: Context<{ Bindings: Env }>, uid: string) {
  const jwt = await new SignJWT({ uid }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("30d").sign(key(c.env.SESSION_SECRET));
  setCookie(c, COOKIE, jwt, { httpOnly: true, secure: secure(c.env), sameSite: "Lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
}

export function endSession(c: Context<{ Bindings: Env }>) {
  deleteCookie(c, COOKIE, { path: "/" });
}

export async function getUid(c: Context<{ Bindings: Env }>): Promise<string | null> {
  const t = getCookie(c, COOKIE);
  if (!t) return null;
  try {
    const { payload } = await jwtVerify(t, key(c.env.SESSION_SECRET));
    return typeof payload.uid === "string" ? payload.uid : null;
  } catch {
    return null;
  }
}
