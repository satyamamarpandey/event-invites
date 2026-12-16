let current: HTMLMediaElement | null = null;

/** Only one song plays at a time: starting one pauses whichever played before. */
export function soloPlay(next: HTMLMediaElement): void {
  if (current && current !== next) current.pause();
  current = next;
}
