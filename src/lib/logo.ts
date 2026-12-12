import type { InviteData } from "@shared/model";
import { logoDate, logoParts, logoSvg, type DrawnLogoStyle } from "@shared/logo";

/** Fetch a tiny font subset (only the glyphs used) from Google Fonts and inline it, so downloads look right anywhere. */
async function embedFont(family: string, text: string, alias: string) {
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, "+")}&text=${encodeURIComponent(text)}`)).text();
    const url = /url\((https:[^)]+)\)/.exec(css)?.[1];
    if (!url) return "";
    const buf = await (await fetch(url)).arrayBuffer();
    let bin = "";
    new Uint8Array(buf).forEach((b) => (bin += String.fromCharCode(b)));
    return `@font-face{font-family:"${alias}";src:url(data:font/woff2;base64,${btoa(bin)})}`;
  } catch {
    return "";
  }
}

/** A self-contained SVG of the invite's logo with real colours and embedded fonts. */
export async function portableLogoSvg(d: InviteData, style: DrawnLogoStyle, font: string, opts: { background?: boolean } = {}) {
  const parts = logoParts(d);
  const date = d.logo?.showDate !== false ? logoDate(d) : "";
  const text = `${parts.a}${parts.b ?? ""}&${date}0123456789·`;
  const [fl, fh, fs] = await Promise.all([embedFont(font, text, "LogoLetters"), embedFont(d.headingFont, text, "LogoHeading"), embedFont(d.scriptFont, "&", "LogoScript")]);
  return logoSvg({
    ...parts,
    style,
    date,
    ink: d.palette.primary,
    accent: d.palette.accent,
    bg: d.palette.surface,
    heading: `"LogoHeading", "${d.headingFont}", Georgia, serif`,
    script: `"LogoScript", "${d.scriptFont}", cursive`,
    font: `"LogoLetters", "${font}", Georgia, serif`,
    fontCss: fl + fh + fs,
    background: opts.background,
    uid: "dl",
  });
}

function save(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

export async function downloadLogoSvg(d: InviteData, style: DrawnLogoStyle, font: string, name: string) {
  save(new Blob([await portableLogoSvg(d, style, font)], { type: "image/svg+xml" }), `${name}.svg`);
}

export async function downloadLogoPng(d: InviteData, style: DrawnLogoStyle, font: string, name: string, size = 2048, background = false) {
  const svg = await portableLogoSvg(d, style, font, { background });
  const img = new Image();
  img.src = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  await img.decode();
  const c = document.createElement("canvas");
  c.width = c.height = size;
  c.getContext("2d")!.drawImage(img, 0, 0, size, size);
  URL.revokeObjectURL(img.src);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
  if (blob) save(blob, `${name}.png`);
}
