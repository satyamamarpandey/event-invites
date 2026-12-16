import type { ReactNode } from "react";

/**
 * A decoration that runs along the top of a section (a garland, a string of lights). On a phone it is drawn once,
 * exactly as designed; on a wider section it keeps that size and repeats, instead of growing tall over the text.
 */
export default function DecorBand({ children }: { children: ReactNode }) {
  return (
    <div className="decor-band" aria-hidden>
      {children}
      {children}
      {children}
    </div>
  );
}
