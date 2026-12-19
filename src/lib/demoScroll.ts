/** Scroll plan for the homepage phone demo: move to each part of the invitation, rest briefly, move on. */
export type Leg = { from: number; to: number; move: number; hold: number };

const MIN_MS = 8000;
const MAX_MS = 11500;
const MAX_STOPS = 8;
const HOLD_MS = 600;

/** Positions worth resting at: the top of every section, plus steps through very tall ones. */
function stopsFor(el: HTMLElement, from: number): number[] {
  const view = el.clientHeight;
  const max = el.scrollHeight - view;
  const origin = el.getBoundingClientRect().top - el.scrollTop;
  const raw = Array.from(el.querySelectorAll<HTMLElement>(".invite-stack > section.card")).flatMap((card) => {
    const top = card.getBoundingClientRect().top - origin;
    const stops = [top - 12];
    for (let y = top + view * 0.75; y < top + card.offsetHeight - view * 0.75; y += view * 0.75) stops.push(y);
    return stops;
  });
  const spaced = raw.sort((a, b) => a - b).reduce<number[]>((kept, y) => {
    const last = kept.length ? kept[kept.length - 1] : from;
    return y - last > view * 0.45 && max - y > view * 0.3 ? [...kept, y] : kept;
  }, []);
  const every = Math.max(1, Math.ceil(spaced.length / (MAX_STOPS - 1)));
  return [...spaced.filter((_, i) => i % every === 0), max];
}

/** Legs from the current position to the end. A resumed scroll gets only its share of the full duration. */
export function planScroll(el: HTMLElement): Leg[] {
  const view = el.clientHeight;
  const max = el.scrollHeight - view;
  const from = el.scrollTop;
  if (max - from < 4) return [];
  const stops = stopsFor(el, from);
  const full = Math.min(MAX_MS, Math.max(MIN_MS, 7000 + (max / view) * 450));
  const duration = Math.max(1500, (full * (max - from)) / max);
  const hold = Math.min(HOLD_MS, (duration * 0.35) / stops.length);
  const moving = duration - hold * stops.length;
  return stops.map((to, i) => {
    const start = i ? stops[i - 1] : from;
    return { from: start, to, move: (moving * (to - start)) / (max - from), hold };
  });
}

export function positionAt(legs: Leg[], ms: number): { y: number; done: boolean } {
  let left = ms;
  for (const leg of legs) {
    if (left < leg.move) return { y: leg.from + (leg.to - leg.from) * (0.5 - Math.cos((Math.PI * left) / leg.move) / 2), done: false };
    left -= leg.move;
    if (left < leg.hold) return { y: leg.to, done: false };
    left -= leg.hold;
  }
  return { y: legs.length ? legs[legs.length - 1].to : 0, done: true };
}
