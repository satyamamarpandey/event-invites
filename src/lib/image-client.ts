// Browser-side: shrink photos before upload so they stay fast on mobile data.
export async function compressImage(file: File, maxSide = 1800, quality = 0.84): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image");
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0, w, h);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not process image"))), "image/jpeg", quality),
  );
}

export async function uploadImage(url: string, file: File, extra: Record<string, string> = {}): Promise<{ url: string; id?: string }> {
  const blob = await compressImage(file);
  const fd = new FormData();
  fd.append("file", blob, "photo.jpg");
  for (const [k, v] of Object.entries(extra)) fd.append(k, v);
  const res = await fetch(url, { method: "POST", body: fd });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Upload failed");
  return json;
}
