/**
 * The corner the small video takes in picture in picture. The integrator sets
 * where it starts; once a viewer moves it, their choice wins on every player
 * of the page and is kept between visits.
 */
export const PIP_CORNERS = ['bottom-right', 'bottom-left', 'top-right', 'top-left'] as const;
export type PipCorner = (typeof PIP_CORNERS)[number];

const STORAGE_KEY = 'sweetamp:pip-corner';

const isCorner = (v: unknown): v is PipCorner => PIP_CORNERS.includes(v as PipCorner);

let chosen: PipCorner | null | undefined;
const listeners = new Set<() => void>();

export const pipCorner = {
  /** The viewer's choice, or `fallback` while they have made none. */
  get(fallback?: PipCorner): PipCorner {
    if (chosen === undefined) {
      let stored: unknown = null;
      // Storage can throw (private mode): then the choice lasts the page.
      try { stored = localStorage.getItem(STORAGE_KEY); } catch { /* none */ }
      chosen = isCorner(stored) ? stored : null;
    }
    return chosen ?? (isCorner(fallback) ? fallback : PIP_CORNERS[0]);
  },

  set(corner: PipCorner): void {
    chosen = corner;
    try { localStorage.setItem(STORAGE_KEY, corner); } catch { /* this page only */ }
    for (const listener of listeners) listener();
  },

  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },

  /** Forgets what was read, so the next `get` reads storage again. For tests. */
  reload(): void {
    chosen = undefined;
  },
};
