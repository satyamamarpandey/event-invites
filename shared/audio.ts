// Song rules shared by the website and the Worker.
export const MAX_AUDIO_BYTES = 12 * 1024 * 1024;
export const AUDIO_HINT = "MP3 or M4A · Up to 12 MB";
export const AUDIO_ACCEPT = "audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,.mp3,.m4a";

/** The file's real audio type, judged by its first bytes: MP3, M4A or AAC. */
export function sniffAudio(b: Uint8Array): "audio/mpeg" | "audio/mp4" | "audio/aac" | null {
  if (b.length < 12) return null;
  if (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) return "audio/mpeg"; // ID3 tag
  if (String.fromCharCode(...b.slice(4, 8)) === "ftyp") return "audio/mp4";
  if (b[0] !== 0xff || (b[1] & 0xe0) !== 0xe0) return null;
  return (b[1] & 0x06) === 0 ? "audio/aac" : "audio/mpeg"; // ADTS frames have no layer bits
}

/** Parses a single `bytes=` range. null: serve everything; "invalid": answer 416. */
export function parseRange(header: string | null | undefined, size: number): { start: number; end: number } | "invalid" | null {
  const m = /^bytes=(\d*)-(\d*)$/.exec(header ?? "");
  if (!m || (!m[1] && !m[2])) return null;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  return start > end || start >= size ? "invalid" : { start, end };
}
