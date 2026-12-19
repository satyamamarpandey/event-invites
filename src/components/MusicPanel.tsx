import { useEffect, useRef, useState } from "react";
import Icon from "@/components/site/icons";
import { soloPlay } from "@/lib/solo";
import { AUDIO_ACCEPT, AUDIO_HINT, MAX_AUDIO_BYTES, sniffAudio } from "@shared/audio";
import type { InviteData } from "@shared/model";

type Props = {
  music: InviteData["music"];
  driveConnected: boolean;
  onConnect: () => void;
  /** Uploads to the host's Drive and resolves with the song's address. */
  onUpload: (file: File, onProgress: (percent: number) => void) => Promise<string>;
  onChange: (music: InviteData["music"]) => void;
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Rejects files the browser cannot actually decode, such as a damaged or renamed file. */
const decodes = (file: File) => new Promise<boolean>((resolve) => {
  const a = new Audio();
  const url = URL.createObjectURL(file);
  const done = (ok: boolean) => { URL.revokeObjectURL(url); resolve(ok); };
  a.onloadedmetadata = () => done(a.duration > 0);
  a.onerror = () => done(false);
  a.src = url;
});

async function check(file: File): Promise<string> {
  if (!/\.(mp3|m4a|aac)$/i.test(file.name) && !file.type.startsWith("audio/")) return "That file is not a song. Please choose an MP3 or M4A file.";
  if (file.size > MAX_AUDIO_BYTES) return "That song is larger than 12 MB. Please choose a smaller file.";
  if (!sniffAudio(new Uint8Array(await file.slice(0, 16).arrayBuffer())) || !(await decodes(file))) return "We couldn't read that song. It may be damaged or not really an MP3 or M4A.";
  return "";
}

function Player({ src }: { src: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const [length, setLength] = useState(0);
  const [volume, setVolume] = useState(1);
  const [broken, setBroken] = useState(false);
  useEffect(() => { setAt(0); setLength(0); setBroken(false); const a = audio.current; return () => a?.pause(); }, [src]);
  const toggle = () => { const a = audio.current; if (!a) return; if (a.paused) a.play().catch(() => setBroken(true)); else a.pause(); };
  return (
    <div className="mp-player">
      <audio ref={audio} src={src} preload="metadata" onPlay={(e) => { soloPlay(e.currentTarget); setPlaying(true); }} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setLength(e.currentTarget.duration)} onError={() => setBroken(true)} />
      <button type="button" className="mp-play" aria-label={playing ? "Pause preview" : "Play preview"} onClick={toggle}>{playing ? <span className="mp-pause" /> : <Icon name="play" size={16} />}</button>
      <input type="range" className="mp-seek" aria-label="Position in song" min={0} max={length || 0} step={0.1} value={Math.min(at, length || 0)} onChange={(e) => { const t = Number(e.target.value); if (audio.current) audio.current.currentTime = t; setAt(t); }} />
      <span className="mp-time">{clock(at)} / {clock(length || 0)}</span>
      <label className="mp-vol">Volume
        <input type="range" min={0} max={1} step={0.05} value={volume} onChange={(e) => { const v = Number(e.target.value); setVolume(v); if (audio.current) audio.current.volume = v; }} />
      </label>
      {broken && <p className="mp-error" role="alert">This song can&apos;t be played right now. Check your Google Drive connection, or upload it again.</p>}
    </div>
  );
}

export default function MusicPanel({ music, driveConnected, onConnect, onUpload, onChange }: Props) {
  const [progress, setProgress] = useState<number | null>(null);
  const [problem, setProblem] = useState("");
  const [uploaded, setUploaded] = useState(false);
  const [rights, setRights] = useState(false);
  const [length, setLength] = useState(0);

  const choose = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    setProblem("");
    const bad = await check(file);
    if (bad) return setProblem(bad);
    setProgress(0);
    try {
      const url = await onUpload(file, setProgress);
      onChange({ url, name: file.name, rights: true });
      setUploaded(true);
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "Upload failed. Please try again.");
    }
    setProgress(null);
  };

  const picker = (label: string, cls: string) => (
    <label className={`btn btn-sm ${cls} mp-pick`}>
      <Icon name="music" size={16} /> {label}
      <input type="file" accept={AUDIO_ACCEPT} className="sr-only" disabled={progress !== null || !rights} onChange={(e) => choose(e.target)} />
    </label>
  );

  return (
    <>
      <p className="hint">Add your favourite song to make your invitation more personal.</p>
      {driveConnected ? (
        <p className="drive-ok">✓ Google Drive connected</p>
      ) : (
        <div className="notice">
          {music.url
            ? "Google Drive is disconnected, so this song may not play for guests. Reconnect to keep it working or to replace it."
            : "Your music is stored in your own Google Drive. Connect your account to upload a song from your device."}
          <button type="button" className="btn btn-sm" onClick={onConnect}>Connect Google Drive</button>
        </div>
      )}
      {music.url ? (
        <div className="ed-sub">
          <p className="mp-name"><Icon name="music" size={16} /> {music.name || "Your song"}</p>
          <Player src={music.url} />
          <audio src={music.url} preload="metadata" onLoadedMetadata={(e) => setLength(Math.floor(e.currentTarget.duration) || 0)} />
          {length > 1 && (
            <label className="mp-vol">Song starts at {clock(music.start ?? 0)}
              <input type="range" min={0} max={length - 1} step={1} value={Math.min(music.start ?? 0, length - 1)} onChange={(e) => onChange({ ...music, start: Number(e.target.value) })} />
            </label>
          )}
          <label className="check mp-on"><input type="checkbox" checked={!music.off} onChange={(e) => onChange({ ...music, off: !e.target.checked })} /> Play as background music</label>
          <div className="mp-actions">
            {driveConnected && picker("Replace Song", "btn-ghost")}
            <button type="button" className="btn btn-sm btn-danger" onClick={() => { setUploaded(false); onChange({ url: "", name: "" }); }}>Remove Song</button>
          </div>
        </div>
      ) : driveConnected && picker("Upload Your Song", "btn-ghost")}
      {driveConnected && <label className="check"><input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} /> I own this song or have permission to use it in my invitation and video</label>}
      <p className="hint">{AUDIO_HINT}</p>
      {uploaded && music.url && progress === null && <p className="hint" role="status">Upload complete. Your song is saved in your Google Drive.</p>}
      {progress !== null && <p className="hint" role="status"><progress max={100} value={progress} aria-label="Upload progress" /> {progress < 100 ? `Uploading ${progress}%` : "Saving to your Drive…"}</p>}
      {problem && <p className="mp-error" role="alert">{problem}</p>}
      <p className="hint">Music starts when a guest taps to open. Only upload music you have the rights to use.</p>
    </>
  );
}
