/**
 * Discoverability: robots.txt, sitemap.xml, llms.txt, humans.txt, security.txt and per-page head tags.
 * Built per request from APP_URL so no domain is hardcoded. Published invitations (/i/*) stay private.
 */
import type { Context, Hono } from "hono";
import { CATALOG } from "../shared/catalog.generated";
import { FAQS } from "../shared/faq";
import { OCCASIONS, PRICES } from "../shared/model";
import type { Env } from "./env";

type Ctx = Context<{ Bindings: Env }>;
type Page = { path: string; title: string; description: string; heading: string; links?: { path: string; label: string }[]; jsonLd?: object[] };

const SUMMARY = `Interactive digital invitations for weddings, birthdays, housewarmings and every celebration. Design free, then pay once (${PRICES.INR.display} in India, ${PRICES.USD.display} elsewhere) to publish one shareable link with RSVPs, wishes and a shared photo album.`;
const PRIVATE_PATHS = ["/api/", "/i/", "/edit/", "/new/", "/dashboard", "/my-designs", "/admin/", "/signin"];
const LEGAL: Record<string, { title: string; description: string }> = {
  "/legal/terms": { title: "Terms of Service", description: "The terms for designing and publishing invitations." },
  "/legal/privacy": { title: "Privacy Policy", description: "What is collected from hosts and guests, and where it is kept." },
  "/contact": { title: "Contact us", description: "How to reach support." },
};

// Googlebot powers Google Search; Google-Extended lets Gemini use the public pages
const CRAWLERS = ["*", "Googlebot", "Google-Extended", "Bingbot", "OAI-SearchBot", "GPTBot", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Applebot"];
const origin = (env: Env) => env.APP_URL.replace(/\/+$/, "");
const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const occasionPage = (o: (typeof OCCASIONS)[number]) => ({ path: `/templates/${o.id}`, label: `${o.label} invitations` });
const templatePage = (t: (typeof CATALOG)[number]) => ({ path: `/demo/${t.id}`, label: `${t.name}: ${t.description}` });
const publicPaths = () => ["/", "/templates", "/custom-design", ...OCCASIONS.map((o) => `/templates/${o.id}`), ...CATALOG.map((t) => `/demo/${t.id}`), ...Object.keys(LEGAL)];

function findPage(path: string, env: Env): Page | null {
  const name = env.APP_NAME;
  const site = origin(env);
  const occasionLinks = OCCASIONS.map(occasionPage);
  if (path === "/") {
    return {
      path, title: `${name} · Interactive invitations`, description: SUMMARY, heading: "Invitations worth opening. Celebrations worth remembering.",
      links: [{ path: "/templates", label: "All templates" }, { path: "/custom-design", label: "Custom design by our team" }, ...occasionLinks],
      jsonLd: [
        { "@type": "Organization", name, url: site, logo: `${site}/android-chrome-512x512.png` },
        { "@type": "WebSite", name, url: site },
        { "@type": "SoftwareApplication", name, url: site, applicationCategory: "DesignApplication", operatingSystem: "Web", description: SUMMARY, offers: Object.entries(PRICES).map(([currency, p]) => ({ "@type": "Offer", price: String(p.amount / 100), priceCurrency: currency })) },
        { "@type": "FAQPage", mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
      ],
    };
  }
  if (path === "/templates") {
    return { path, title: `Invitation templates · ${name}`, description: `${CATALOG.length} interactive invitation templates for weddings, birthdays, baby showers, housewarmings, festivals, office parties and more.`, heading: "Invitation templates", links: occasionLinks };
  }
  if (path === "/custom-design") {
    return { path, title: `Custom invitation design · ${name}`, description: "Share your details, photos and ideas. Our team creates a digital invitation for your celebration and delivers it within 7 days.", heading: "Love the design? Let us personalize it for you." };
  }
  if (path in LEGAL) return { path, ...LEGAL[path], title: `${LEGAL[path].title} · ${name}`, heading: LEGAL[path].title };
  const occasion = OCCASIONS.find((o) => path === `/templates/${o.id}`);
  if (occasion) {
    return { path, title: `${occasion.label} invitation templates · ${name}`, description: `Interactive ${occasion.label.toLowerCase()} invitations. ${occasion.blurb}.`, heading: `${occasion.label} invitations`, links: CATALOG.filter((t) => t.occasion === occasion.id).map(templatePage) };
  }
  const template = CATALOG.find((t) => path === `/demo/${t.id}`);
  if (template) {
    const label = OCCASIONS.find((o) => o.id === template.occasion)?.label ?? "Event";
    return { path, title: `${template.name}: ${label.toLowerCase()} invitation template · ${name}`, description: `${template.description} Open it as a guest would, then make it yours.`, heading: `${template.name} ${label.toLowerCase()} invitation`, links: [{ path: `/templates/${template.occasion}`, label: `More ${label.toLowerCase()} invitations` }] };
  }
  return null;
}

/** Serves the app shell with this page's own title, description, canonical link and a text version. */
async function renderPage(c: Ctx) {
  const shell = await c.env.ASSETS.fetch(new Request(new URL("/index.html", c.req.url)));
  const page = findPage(c.req.path.replace(/(.)\/+$/, "$1"), c.env);
  if (!page) return shell;
  const site = origin(c.env);
  const url = site + (page.path === "/" ? "/" : page.path);
  const image = `${site}/brand/event-invites-logo.png`;
  const meta = (attr: "name" | "property", key: string, value: string) => `<meta ${attr}="${key}" content="${esc(value)}">`;
  const head = [
    `<link rel="canonical" href="${esc(url)}">`,
    meta("property", "og:type", "website"), meta("property", "og:site_name", c.env.APP_NAME), meta("property", "og:title", page.title),
    meta("property", "og:description", page.description), meta("property", "og:url", url), meta("property", "og:image", image),
    meta("name", "twitter:card", "summary"), meta("name", "robots", "index, follow, max-image-preview:large, max-snippet:-1"),
    // ownership proof for Search Console and Bing Webmaster Tools, shown once the values are set
    ...(c.env.GOOGLE_SITE_VERIFICATION ? [meta("name", "google-site-verification", c.env.GOOGLE_SITE_VERIFICATION)] : []),
    ...(c.env.BING_SITE_VERIFICATION ? [meta("name", "msvalidate.01", c.env.BING_SITE_VERIFICATION)] : []),
    ...(page.jsonLd ?? []).map((d) => `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", ...d }).replace(/</g, "\\u003c")}</script>`),
  ].join("");
  const text = `<noscript><h1>${esc(page.heading)}</h1><p>${esc(page.description)}</p><ul>${(page.links ?? []).map((l) => `<li><a href="${l.path}">${esc(l.label)}</a></li>`).join("")}</ul></noscript>`;
  const headers = new Headers(shell.headers);
  headers.delete("etag");
  return new HTMLRewriter()
    .on("title", { element: (e) => void e.setInnerContent(page.title) })
    .on('meta[name="description"]', { element: (e) => void e.setAttribute("content", page.description) })
    .on("head", { element: (e) => void e.append(head, { html: true }) })
    .on("body", { element: (e) => void e.append(text, { html: true }) })
    .transform(new Response(shell.body, { status: shell.status, headers }));
}

function robots(env: Env) {
  return [...CRAWLERS.map((bot) => `User-agent: ${bot}`), "Allow: /", ...PRIVATE_PATHS.map((p) => `Disallow: ${p}`), "", `Sitemap: ${origin(env)}/sitemap.xml`, ""].join("\n");
}

function sitemap(env: Env) {
  const urls = publicPaths().map((p) => `  <url><loc>${esc(origin(env) + p)}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/** https://llmstxt.org format. `full` adds every template and the FAQ. */
function llms(env: Env, full: boolean) {
  const link = (path: string, label: string, note: string) => `- [${label}](${origin(env)}${path}): ${note}`;
  const lines = [
    `# ${env.APP_NAME}`, "", `> ${SUMMARY}`, "",
    "## Main pages",
    link("/templates", "Templates", `${CATALOG.length} interactive designs, previewable without an account`),
    link("/custom-design", "Custom design", "the team personalizes an invitation and delivers it within 7 days"),
    "", "## Occasions",
    ...OCCASIONS.map((o) => link(`/templates/${o.id}`, o.label, o.blurb)),
    "", "## Policies",
    ...Object.entries(LEGAL).map(([path, p]) => link(path, p.title, p.description)),
  ];
  if (full) {
    lines.push("", "## Templates", ...CATALOG.map((t) => link(`/demo/${t.id}`, t.name, `${t.description} (${t.occasion}; ${t.tags.join(", ")})`)));
    lines.push("", "## Frequently asked questions", ...FAQS.flatMap((f) => ["", `### ${f.q}`, f.a]));
  } else lines.push("", "## Optional", link("/llms-full.txt", "Full details", "every template and the FAQ"));
  return `${lines.join("\n")}\n`;
}

const humans = (env: Env) => `/* TEAM */\nSite: ${env.APP_NAME}\nContact: ${env.SUPPORT_EMAIL}\n\n/* SITE */\nLanguage: English\nStack: React, Vite, Cloudflare Workers, D1\n`;

export function registerSeo(app: Hono<{ Bindings: Env }>) {
  const file = (path: string, type: string, body: (env: Env) => string) =>
    app.get(path, (c) => c.body(body(c.env), 200, { "Content-Type": `${type}; charset=utf-8`, "Cache-Control": "public, max-age=3600" }));
  file("/robots.txt", "text/plain", robots);
  file("/sitemap.xml", "application/xml", sitemap);
  file("/llms.txt", "text/plain", (env) => llms(env, false));
  file("/llm.txt", "text/plain", (env) => llms(env, false));
  file("/llms-full.txt", "text/plain", (env) => llms(env, true));
  file("/humans.txt", "text/plain", humans);
  // the old refund page: the policy now lives in the Terms
  app.get("/legal/refunds", (c) => c.redirect("/legal/terms", 301));
  // security.txt needs a real mailbox, so it stays off while SUPPORT_EMAIL is the placeholder
  app.get("/.well-known/security.txt", (c) => {
    if (!c.env.SUPPORT_EMAIL || c.env.SUPPORT_EMAIL.endsWith("@example.com")) return c.notFound();
    const expires = new Date(Date.now() + 180 * 86400_000).toISOString();
    return c.text(`Contact: mailto:${c.env.SUPPORT_EMAIL}\nExpires: ${expires}\nCanonical: ${origin(c.env)}/.well-known/security.txt\n`);
  });
  for (const path of ["/", "/templates", "/templates/:occasion", "/demo/:id", "/custom-design", ...Object.keys(LEGAL)]) app.get(path, renderPage);
}
