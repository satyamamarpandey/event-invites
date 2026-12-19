export async function compressImage(file: Blob, maxSide = 1800, quality = 0.84): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Could not process image"))), "image/jpeg", quality));
}

/** 1200x630 cover-cropped JPEG under ~250 KB, for WhatsApp / iMessage link previews. */
export async function makeShareImage(src: string): Promise<Blob> {
  const blob = await (await fetch(src, { credentials: "include" })).blob();
  const bmp = await createImageBitmap(blob);
  const W = 1200, H = 630;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const s = Math.max(W / bmp.width, H / bmp.height);
  const w = bmp.width * s, h = bmp.height * s;
  // Bias the crop upwards: faces tend to be in the top third of portraits.
  canvas.getContext("2d")!.drawImage(bmp, (W - w) / 2, Math.min(0, (H - h) * 0.3), w, h);
  for (const q of [0.8, 0.7, 0.6, 0.5]) {
    const out = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", q));
    if (out && out.size < 260_000) return out;
  }
  return new Promise((r, j) => canvas.toBlob((b) => (b ? r(b) : j(new Error("preview failed"))), "image/jpeg", 0.45));
}

/** Like uploadBlob, reporting how much has been sent. */
export function uploadWithProgress(url: string, blob: Blob, filename: string, onProgress: (percent: number) => void): Promise<{ id: string; url: string }> {
  return new Promise((resolve, reject) => {
    const fd = new FormData();
    fd.append("file", blob, filename);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.withCredentials = true;
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onerror = () => reject(new Error("Network problem. Please try again."));
    xhr.onload = () => {
      let j: { id?: string; url?: string; error?: string; code?: string } = {};
      try { j = JSON.parse(xhr.responseText); } catch { /* reported below */ }
      if (xhr.status < 300 && j.url) resolve({ id: j.id ?? "", url: j.url });
      else reject(Object.assign(new Error(j.error || "Upload failed. Please try again."), { code: j.code }));
    };
    xhr.send(fd);
  });
}

export async function uploadBlob(url: string, blob: Blob, filename: string, extra: Record<string, string> = {}) {
  const fd = new FormData();
  fd.append("file", blob, filename);
  for (const [k, v] of Object.entries(extra)) fd.append(k, v);
  const res = await fetch(url, { method: "POST", body: fd, credentials: "include" });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(j.error || "Upload failed"), { code: j.code });
  return j as { id: string; url: string };
}

export async function uploadPhoto(url: string, file: File, extra: Record<string, string> = {}) {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image");
  return uploadBlob(url, await compressImage(file), "photo.jpg", extra);
}

export const WELCOME_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** A photo becomes a light JPEG; a logo keeps its transparent background and is only made smaller when it is huge. */
export async function prepareWelcomeImage(file: File, logo: boolean): Promise<{ blob: Blob; name: string }> {
  if (!WELCOME_IMAGE_TYPES.includes(file.type)) throw new Error("Please choose a PNG, JPG or WebP image.");
  if (file.size > 10 * 1024 * 1024) throw new Error("That image is larger than 10 MB. Please choose a smaller one.");
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error("We couldn't read that image. It may be damaged.");
  if (!logo) return { blob: await compressImage(file, 1400, 0.86), name: "welcome-photo.jpg" };
  const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size < 1.5 * 1024 * 1024) return { blob: file, name: file.name || "welcome-logo.png" };
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
  if (!blob) throw new Error("We couldn't process that logo.");
  return { blob, name: "welcome-logo.png" };
}
