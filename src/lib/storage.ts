import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { randomUUID } from "crypto";
import { mkdir, writeFile, readFile } from "fs/promises";
import path from "path";

const useS3 = !!process.env.S3_BUCKET;
let client: S3Client | null = null;
function s3() {
  if (!client) {
    client = new S3Client({
      region: process.env.S3_REGION || "auto",
      endpoint: process.env.S3_ENDPOINT || undefined,
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
      },
    });
  }
  return client;
}

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/aac": "aac",
};
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const ALLOWED_AUDIO_TYPES = ["audio/mpeg", "audio/mp4", "audio/x-m4a", "audio/aac"];
export const MAX_AUDIO_BYTES = 10 * 1024 * 1024;
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

/** Store a file and return its public URL (absolute for S3, site-relative for local dev). */
export async function saveFile(buf: Buffer, contentType: string, folder: string): Promise<string> {
  const key = `${folder}/${randomUUID()}.${EXT[contentType] || "bin"}`;
  if (useS3) {
    await s3().send(
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET!,
        Key: key,
        Body: buf,
        ContentType: contentType,
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
    return `${(process.env.S3_PUBLIC_URL || "").replace(/\/$/, "")}/${key}`;
  }
  if (process.env.VERCEL) throw new Error("Configure S3_BUCKET: local disk is not persistent on Vercel");
  const dest = path.join(process.cwd(), "public", "uploads", key);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, buf);
  return `/uploads/${key}`;
}

export async function loadFile(url: string): Promise<Buffer> {
  if (url.startsWith("/uploads/")) {
    const p = path.join(process.cwd(), "public", path.normalize(url).replace(/^(\.\.[/\\])+/, ""));
    return readFile(p);
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`fetch ${url}: ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

export function absoluteUrl(u: string) {
  if (/^https?:\/\//.test(u)) return u;
  return `${(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "")}${u}`;
}
