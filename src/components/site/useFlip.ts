import { useLayoutEffect, useRef, type RefObject } from "react";

/**
 * FLIP layout animation for a grid whose children carry `data-flip="<id>"`.
 * Items that stay glide from their old position to the new one; new items fade and scale in.
 * `dep` should change whenever the set or order of items changes.
 */
export function useFlip(container: RefObject<HTMLElement | null>, dep: unknown) {
  const prev = useRef<Map<string, { x: number; y: number }>>(new Map());
  const first = useRef(true);
  useLayoutEffect(() => {
    const root = container.current;
    if (!root) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const next = new Map<string, { x: number; y: number }>();
    const els = Array.from(root.querySelectorAll<HTMLElement>("[data-flip]"));
    const origin = root.getBoundingClientRect();
    let entering = 0;
    for (const el of els) {
      const id = el.dataset.flip!;
      const r = el.getBoundingClientRect();
      const pos = { x: r.left - origin.left, y: r.top - origin.top };
      next.set(id, pos);
      if (reduce || first.current || typeof el.animate !== "function") continue;
      const was = prev.current.get(id);
      if (was) {
        const dx = was.x - pos.x, dy = was.y - pos.y;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 520, easing: "cubic-bezier(.2,.8,.2,1)" });
        }
      } else {
        el.animate(
          [{ opacity: 0, transform: "translateY(18px) scale(.96)" }, { opacity: 1, transform: "none" }],
          { duration: 480, delay: Math.min(entering++, 10) * 45, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" },
        );
      }
    }
    prev.current = next;
    first.current = false;
  }, [container, dep]);
}
