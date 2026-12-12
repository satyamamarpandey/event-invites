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
