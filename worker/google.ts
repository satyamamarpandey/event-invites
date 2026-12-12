// Google OAuth (sign-in + optional Drive) and Drive storage.
// Drive uses the `drive.file` scope: the app can only see files it created,
// so couples keep full ownership and can delete, edit or download them from Drive.
import { createRemoteJWKSet, jwtVerify } from "jose";
import type { Env } from "./env";
import { decrypt } from "./crypto";

export const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
const JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

export function authUrl(env: Env, state: string, withDrive: boolean, loginHint?: string) {
  const p = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: `${env.APP_URL}/api/auth/google/callback`,
    response_type: "code",
    scope: ["openid", "email", "profile", ...(withDrive ? [DRIVE_SCOPE] : [])].join(" "),
    state,
    include_granted_scopes: "true",
    prompt: withDrive ? "consent" : "select_account",
    access_type: withDrive ? "offline" : "online",
  });
  if (loginHint) p.set("login_hint", loginHint);
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

export async function exchangeCode(env: Env, code: string) {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: `${env.APP_URL}/api/auth/google/callback`,
      grant_type: "authorization_code",
    }),
  });
  const j = (await res.json()) as { id_token?: string; refresh_token?: string; access_token?: string; scope?: string; error?: string };
  if (!res.ok || !j.id_token) throw new Error(j.error || "Google sign-in failed");
  const { payload } = await jwtVerify(j.id_token, JWKS, { issuer: ["https://accounts.google.com", "accounts.google.com"], audience: env.GOOGLE_CLIENT_ID });
  if (!payload.email || payload.email_verified === false) throw new Error("Google account email is not verified");
  return {
    email: String(payload.email).toLowerCase(),
    name: (payload.name as string) || null,
    picture: (payload.picture as string) || null,
    refreshToken: j.refresh_token || null,
    hasDrive: (j.scope || "").includes(DRIVE_SCOPE),
  };
}

// Access tokens are cached per isolate.
const tokenCache = new Map<string, { token: string; exp: number }>();

export class DriveNotConnected extends Error {}

export async function accessToken(env: Env, userId: string, refreshEnc: string | null): Promise<string> {
  if (!refreshEnc) throw new DriveNotConnected("Google Drive is not connected");
  const hit = tokenCache.get(userId);
  if (hit && hit.exp > Date.now() + 60_000) return hit.token;
  const refresh = await decrypt(env.TOKEN_ENC_KEY, refreshEnc);
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, refresh_token: refresh, grant_type: "refresh_token" }),
  });
  const j = (await res.json()) as { access_token?: string; expires_in?: number; error?: string };
  if (!res.ok || !j.access_token) throw new DriveNotConnected(j.error === "invalid_grant" ? "Google Drive access was removed. Please reconnect Drive." : "Could not reach Google Drive");
  tokenCache.set(userId, { token: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 });
  return j.access_token;
}

const API = "https://www.googleapis.com/drive/v3";

export async function createFolder(token: string, name: string, parent?: string) {
  const res = await fetch(`${API}/files?fields=id`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ name, mimeType: "application/vnd.google-apps.folder", ...(parent ? { parents: [parent] } : {}) }),
  });
  const j = (await res.json()) as { id?: string; error?: { message?: string } };
  if (!res.ok || !j.id) throw new Error(j.error?.message || "Could not create Drive folder");
  return j.id;
}

export async function uploadFile(token: string, parent: string, name: string, mime: string, body: ArrayBuffer) {
  const boundary = `b${crypto.randomUUID()}`;
  const meta = JSON.stringify({ name, parents: [parent] });
  const head = new TextEncoder().encode(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: ${mime}\r\n\r\n`);
  const tail = new TextEncoder().encode(`\r\n--${boundary}--`);
  const payload = new Uint8Array(head.length + body.byteLength + tail.length);
  payload.set(head, 0);
  payload.set(new Uint8Array(body), head.length);
  payload.set(tail, head.length + body.byteLength);
  const res = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": `multipart/related; boundary=${boundary}` },
    body: payload,
  });
  const j = (await res.json()) as { id?: string; error?: { message?: string } };
  if (!res.ok || !j.id) throw new Error(j.error?.message || "Upload to Google Drive failed");
  return j.id;
}

export function downloadFile(token: string, fileId: string) {
  return fetch(`${API}/files/${encodeURIComponent(fileId)}?alt=media`, { headers: { Authorization: `Bearer ${token}` } });
}

export async function deleteFile(token: string, fileId: string) {
  const res = await fetch(`${API}/files/${encodeURIComponent(fileId)}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
  return res.ok || res.status === 404;
}

export const folderUrl = (id: string) => `https://drive.google.com/drive/folders/${id}`;
