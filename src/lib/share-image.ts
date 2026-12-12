import sharp from "sharp";
import { loadFile, saveFile } from "./storage";
import type { InviteData } from "./invite";

/**
 * Link previews (WhatsApp, iMessage, Slack, Facebook, X) use og:image.
 * WhatsApp silently drops images that are large, so we make a 1200x630 JPEG
 * from the couple's first pre-wedding photo and keep it well under 300 KB.
 */
export async function ensureShareImage(data: InviteData, inviteId: string): Promise<InviteData> {
  const first = data.gallery?.photos?.[0];
  if (!first) return { ...data, shareImage: undefined, shareImageSource: undefined };
  if (first === data.shareImageSource && data.shareImage) return data;
  try {
    const input = await loadFile(first);
    let quality = 78;
    let out = await sharp(input).rotate().resize(1200, 630, { fit: "cover", position: "attention" }).jpeg({ quality, mozjpeg: true }).toBuffer();
    while (out.length > 280_000 && quality > 40) {
      quality -= 12;
      out = await sharp(input).rotate().resize(1200, 630, { fit: "cover", position: "attention" }).jpeg({ quality, mozjpeg: true }).toBuffer();
    }
    const url = await saveFile(out, "image/jpeg", `invites/${inviteId}/share`);
    return { ...data, shareImage: url, shareImageSource: first };
  } catch (e) {
    console.error("share image failed", e);
    return { ...data, shareImage: first, shareImageSource: first };
  }
}
