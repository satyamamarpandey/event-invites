import "@/styles/device.css";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

export type Device = "mobile" | "tablet" | "desktop" | "full";

export const DEVICES: { id: Device; label: string }[] = [
  { id: "mobile", label: "Mobile" },
  { id: "tablet", label: "Tablet" },
  { id: "desktop", label: "Desktop" },
  { id: "full", label: "Full screen" },
];

/** Screen sizes the invitation is laid out at; a smaller preview pane shows the same layout, reduced to fit. */
const SIZE: Record<"tablet" | "desktop", { w: number; h: number }> = { tablet: { w: 820, h: 1180 }, desktop: { w: 1440, h: 900 } };

type Props = { device: Device; onClose: () => void; children: ReactNode };

/**
 * Shows the invitation at a real device width, so its layout is exactly what that device gets. Only the finished
 * picture is reduced to fit the pane: the invitation itself is laid out at full size.
 */
export default function DevicePreview({ device, onClose, children }: Props) {
  const pane = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const size = device === "tablet" || device === "desktop" ? SIZE[device] : null;

  useLayoutEffect(() => {
    if (!size || !pane.current) return;
    const el = pane.current;
    // room left for the pane's padding (16 each side), the frame border and the size note below it
    const fit = () => setScale(Math.min(1, (el.clientWidth - 52) / size.w, (el.clientHeight - 100) / size.h));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [size?.w, size?.h]);

  if (device === "full")
    return (
      <div className="device-full" role="dialog" aria-modal="true" aria-label="Full-screen preview">
        <button type="button" className="btn btn-sm device-close" onClick={onClose}>Close full screen</button>
        <div className="device-screen">{children}</div>
      </div>
    );
  if (!size) return null;
  return (
    <div className="device-pane" ref={pane}>
      <div className={`device-frame device-${device}`} style={{ width: size.w * scale, height: size.h * scale }}>
        <div className="device-screen" style={{ width: size.w, height: size.h, transform: `scale(${scale}) translateZ(0)` }}>{children}</div>
      </div>
      <p className="device-note">{device === "tablet" ? "Tablet" : "Laptop"} · {size.w} × {size.h}{scale < 1 ? ` · shown at ${Math.round(scale * 100)}%` : ""}</p>
    </div>
  );
}
