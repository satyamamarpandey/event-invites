import { useRef, useState } from "react";
import { compressImage } from "@/lib/image";
import { AUDIO_ACCEPT, AUDIO_HINT, MAX_AUDIO_BYTES, sniffAudio } from "@shared/audio";
import { FILE_TYPES, MAX_FILE_BYTES, MAX_FILES, type RequestFile } from "@shared/custom";

type Pending = { key: string; file: File; preview: string; progress: number; error: string };

export const fileUrl = (id: string): string => `/api/custom/files/${id}`;

function upload(url: string, blob: Blob, name: string, onProgress: (p: number) => void): Promise<RequestFile> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const body = new FormData();
    body.append("file", blob, name);
    xhr.open("POST", url);
    xhr.withCredentials = true;
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onerror = () => reject(new Error("Network problem. Please retry."));
    xhr.onload = () => {
      let json: { file?: RequestFile; error?: string } = {};
      try { json = JSON.parse(xhr.responseText); } catch { /* handled below */ }
      if (xhr.status < 300 && json.file) resolve(json.file);
      else reject(new Error(json.error || "Upload failed. Please retry."));
    };
    xhr.send(body);
  });
}

export function FileList({ files, onRemove }: { files: RequestFile[]; onRemove?: (f: RequestFile) => void }) {
  return (
    <ul className="cf-files">
      {files.map((f) => (
        <li key={f.id}>
          <a href={fileUrl(f.id)} target="_blank" rel="noreferrer">
            {f.mime.startsWith("image/") ? <img src={fileUrl(f.id)} alt="" loading="lazy" /> : <span className="cf-pdf">{f.mime.startsWith("audio/") ? "♫" : "PDF"}</span>}
            <span>{f.name}</span>
          </a>
          {onRemove && <button type="button" className="cf-x" aria-label={`Remove ${f.name}`} onClick={() => onRemove(f)}>×</button>}
        </li>
      ))}
    </ul>
  );
}

interface AttachmentsProps {
  files: RequestFile[];
  onAdded: (f: RequestFile) => void;
  onRemove?: (f: RequestFile) => void;
  endpoint?: string;
  label?: string;
  song?: boolean; // one MP3 or M4A instead of photos and documents
}

/** Upload with per-file progress, previews, removal and retry. */
export default function Attachments({ files, onAdded, onRemove, endpoint = "/api/custom/files", label = "Add photos or documents", song = false }: AttachmentsProps) {
  const [pending, setPending] = useState<Pending[]>([]);
  const [problem, setProblem] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const patch = (key: string, p: Partial<Pending>) => setPending((list) => list.map((x) => (x.key === key ? { ...x, ...p } : x)));
  const drop = (item: Pending) => { URL.revokeObjectURL(item.preview); setPending((list) => list.filter((x) => x.key !== item.key)); };

  const send = async (item: Pending) => {
    patch(item.key, { error: "", progress: 0 });
    try {
      const isImage = item.file.type.startsWith("image/");
      const blob = isImage ? await compressImage(item.file, 2000) : item.file;
      if (song && !sniffAudio(new Uint8Array(await item.file.slice(0, 16).arrayBuffer()))) throw new Error("We couldn't read that song. Please choose a working MP3 or M4A.");
      if (blob.size > (song ? MAX_AUDIO_BYTES : MAX_FILE_BYTES)) throw new Error(`This file is larger than ${song ? 12 : 5} MB.`);
      const name = blob === item.file ? item.file.name : item.file.name.replace(/\.\w+$/, "") + ".jpg";
      onAdded(await upload(endpoint, blob, name, (progress) => patch(item.key, { progress })));
      drop(item);
    } catch (e) {
      patch(item.key, { error: e instanceof Error ? e.message : "Upload failed" });
    }
  };

  const pick = (list: globalThis.FileList | null) => {
    if (!list?.length) return;
    const room = (song ? 1 : MAX_FILES) - files.length - pending.length;
    const chosen = Array.from(list);
    const good = chosen.filter((f) => (song ? f.type.startsWith("audio/") || /\.(mp3|m4a)$/i.test(f.name) : FILE_TYPES.includes(f.type))).slice(0, Math.max(0, room));
    setProblem(good.length < chosen.length ? (song ? "Please choose one MP3 or M4A song." : `Only JPG, PNG, WebP or PDF files can be attached, up to ${MAX_FILES} in all.`) : "");
    const items = good.map((file, i) => ({ key: `${Date.now()}-${i}`, file, preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : "", progress: 0, error: "" }));
    setPending((p) => [...p, ...items]);
    items.forEach(send);
    if (input.current) input.current.value = "";
  };

  return (
    <div className="cf-attach cf-wide">
      {!(song && (files.length || pending.length)) && <button type="button" className="cf-drop" onClick={() => input.current?.click()}
        onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files); }}>
        <strong>{label}</strong>
        <span>{song ? `${AUDIO_HINT}. Only upload music you have permission to use.` : "JPG, PNG, WebP or PDF, up to 5 MB each. Only you and our team can see them."}</span>
      </button>}
      <input ref={input} type="file" hidden multiple={!song} accept={song ? AUDIO_ACCEPT : FILE_TYPES.join(",")} onChange={(e) => pick(e.target.files)} />
      {problem && <p className="cf-error" role="alert">{problem}</p>}
      {pending.length > 0 && (
        <ul className="cf-files">
          {pending.map((p) => (
            <li key={p.key}>
              <span className="cf-pending">
                {p.preview ? <img src={p.preview} alt="" /> : <span className="cf-pdf">{song ? "♫" : "PDF"}</span>}
                <span>{p.file.name}{p.error ? <em className="cf-error">{p.error}</em> : <progress max={100} value={p.progress} aria-label={`Uploading ${p.file.name}`} />}</span>
              </span>
              {p.error && <button type="button" className="btn btn-sm btn-ghost" onClick={() => send(p)}>Retry</button>}
              <button type="button" className="cf-x" aria-label={`Remove ${p.file.name}`} onClick={() => drop(p)}>×</button>
            </li>
          ))}
        </ul>
      )}
      <FileList files={files} onRemove={onRemove} />
    </div>
  );
}
