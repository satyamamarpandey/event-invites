/**
 * Entry point for deploying with the built site bundled into the Worker (no Static Assets upload).
 * Serves dist/ files itself and falls back to index.html for client-side routes.
 */
import app from "./index";
import type { Env } from "./env";
// @ts-ignore generated at deploy time by scripts/embed-assets.mjs
import { FILES } from "./static.generated";

const files = FILES as Record<string, { type: string; b64: boolean; body: string }>;

function serve(path: string): Response {
  const f = files[path] ?? files["/index.html"];
  const body = f.b64 ? Uint8Array.from(atob(f.body), (ch) => ch.charCodeAt(0)) : f.body;
  const immutable = path.startsWith("/assets/") && !!files[path];
  return new Response(body, { headers: { "Content-Type": f.type, "Cache-Control": immutable ? "public, max-age=31536000, immutable" : "no-cache" } });
}

const ASSETS = { fetch: async (input: Request | string) => serve(new URL(typeof input === "string" ? input : input.url).pathname) } as unknown as Fetcher;

export default {
  fetch(req: Request, env: Env, ctx: ExecutionContext) {
    const e = { ...env, ASSETS };
    const path = new URL(req.url).pathname;
    const dynamic = /^\/(api|i|media|templates|demo|legal)(\/|$)/.test(path) || /^\/(custom-design|contact|robots\.txt|sitemap\.xml|llms?(-full)?\.txt|humans\.txt|\.well-known\/security\.txt)?$/.test(path);
    if (dynamic) return app.fetch(req, e, ctx);
    return serve(path === "/" ? "/index.html" : path);
  },
};
