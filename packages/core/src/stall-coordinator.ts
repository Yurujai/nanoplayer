/**
 * When one content stream runs out of data, the others are held so they do
 * not run away from it (S1: 7 ms drift peak instead of letting the master run).
 */
import type { MediaEngine } from './engine.js';

export class StallCoordinator {
  readonly #stalled = new Set<string>();
  #pausedHere = false;
  /** Paused here, or just let go: their events are not the viewer's doing. */
  readonly #held = new Set<string>();
  readonly #released = new Set<string>();
  #playing = false;
  #wanted = false;

  constructor(private readonly engines: () => Iterable<[string, MediaEngine]>) {}

  /** Whether the content actually started playing, not merely was asked to. */
  get playing(): boolean {
    return this.#playing;
  }

  /** Played and not paused by the user since, even if held back right now. */
  get wanted(): boolean {
    return this.#wanted;
  }

  /** Waiting for another stream: for the viewer it is still playing. */
  isHeld(streamId: string): boolean {
    return this.#held.has(streamId);
  }

  /** Whether a `pause` of this stream comes from holding it back. */
  causedPause(streamId: string): boolean {
    return this.#held.has(streamId) || this.#released.has(streamId);
  }

  /** Whether a `play` of this stream comes from letting it go; asked once. */
  causedPlay(streamId: string): boolean {
    return this.#released.delete(streamId);
  }

  isStalled(streamId: string): boolean {
    return this.#stalled.has(streamId);
  }

  markPlaying(): void {
    this.#playing = true;
    this.#wanted = true;
  }

  markNotPlaying(): void {
    this.#playing = false;
  }

  /** What was held here is not resumed: that would restart a video the user paused. */
  userPaused(): void {
    this.#playing = false;
    this.#wanted = false;
    this.#letGo();
  }

  #letGo(): void {
    this.#pausedHere = false;
    this.#held.clear();
    this.#released.clear();
  }

  stallStarted(streamId: string): void {
    this.#stalled.add(streamId);
    // The initial `waiting` of HLS start-up is normal: only act once it played.
    if (!this.#playing) return;
    for (const [id, engine] of this.engines()) {
      // Pausing the stalled one aborts its own in-flight play().
      if (this.#stalled.has(id)) continue;
      this.#pausedHere = true;
      if (!engine.paused) this.#held.add(id);
      engine.pause();
    }
  }

  stallEnded(streamId: string): void {
    this.#stalled.delete(streamId);
    // Stalls are per stream: with one shared flag a second stalled stream stayed
    // paused forever (733 ms of drift stuck after seeking back in a dual live).
    if (this.#stalled.size > 0 || !this.#pausedHere) return;
    const held = [...this.#held];
    this.#letGo();
    for (const id of held) this.#released.add(id);
    for (const [id, engine] of this.engines()) void engine.play().catch(() => { this.#released.delete(id); });
  }

  reset(): void {
    this.#stalled.clear();
    this.#letGo();
    this.#wanted = false;
  }
}
