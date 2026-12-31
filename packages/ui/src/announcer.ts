/** How long a message is left alone before the next one may replace it. */
const SETTLE_MS = 500;

/**
 * What the player says to a screen reader, through one live region.
 *
 * Starting a video fires play, pause and play again within a moment, and holding
 * an arrow key changes the volume many times a second. The first message goes out
 * at once; of those right behind it only the last does, and only if it says
 * something else.
 */
export class Announcer {
  readonly element: HTMLElement;
  #timer: ReturnType<typeof setTimeout> | null = null;
  #next: string | null = null;
  #urgent = false;

  constructor(doc: Document) {
    this.element = doc.createElement('div');
    this.element.className = 'sa__sr';
    // Unnamed on purpose: VoiceOver would read the name before every message
    // (see docs/browser-quirks.md#voiceover-silence).
    this.element.setAttribute('role', 'status');
    this.element.setAttribute('aria-live', 'polite');
  }

  say(message: string): void {
    if (this.#urgent) return;
    if (this.#timer !== null) this.#next = message;
    else this.#write(message);
  }

  /** An error: at once, and the pause that follows it does not talk over it. */
  interrupt(message: string): void {
    this.destroy();
    this.#write(message);
    this.#urgent = true;
  }

  destroy(): void {
    if (this.#timer !== null) clearTimeout(this.#timer);
    this.#timer = null;
    this.#next = null;
    this.#urgent = false;
  }

  #write(message: string): void {
    this.element.textContent = message;
    this.#timer = setTimeout(() => {
      const next = this.#next;
      this.destroy();
      if (next !== null && next !== this.element.textContent) this.#write(next);
    }, SETTLE_MS);
  }
}
