import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";

/** Scroll-reveal wrapper. Adds `.is-in` once the element enters the viewport; CSS does the rest. */
export default function Reveal({ as, children, className = "", delay = 0, kind = "up", style, ...rest }: {
  as?: ElementType; children?: ReactNode; className?: string; delay?: number; kind?: "up" | "fade" | "scale" | "left" | "right"; style?: CSSProperties;
} & Record<string, unknown>) {
  const Tag: ElementType = as ?? "div";
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") { el.classList.add("is-in"); return; }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { el.classList.add("is-in"); io.disconnect(); }
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`rv rv-${kind} ${className}`} style={{ ...style, "--rv-d": `${delay}ms` } as CSSProperties} {...rest}>
      {children}
    </Tag>
  );
}
