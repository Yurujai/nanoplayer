/**
 * The content streams: their engines, the boxes they mount in and the
 * synchronizer that keeps them together. Only the mechanics; position, muting
 * and callbacks are decided by the caller.
 */
import type { CoreEvents } from './core-events.js';
import { selectEngine, type AttachOptions, type EngineFactory, type MediaEngine } from './engine.js';
import { playerError } from './errors.js';
import type { EventBus } from './events.js';
import type { Manifest, Stream } from './manifest.js';
import { masterStream, slaveStreams } from './manifest-queries.js';
import { Synchronizer, type SyncProfile } from './sync.js';

export interface ContentSetOptions {
  container: HTMLElement;
  engines: readonly EngineFactory[];
  bus: EventBus<CoreEvents>;
  syncProfile?: SyncProfile;
}

export class ContentSet {
  readonly #engines = new Map<string, MediaEngine>();
  readonly #boxes = new Map<string, HTMLElement>();
  readonly #loading = new Map<string, MediaEngine>();
  #sync: Synchronizer | null = null;
  #masterId: string | null = null;
  /** Bumped by a pause, so a `play` still waiting for data does not go on. */
  #turn = 0;

  constructor(private readonly options: ContentSetOptions) {}

  engine(streamId: string): MediaEngine | null {
    return this.#engines.get(streamId) ?? null;
  }

  entries(): IterableIterator<[string, MediaEngine]> {
    return this.#engines.entries();
  }

  /** Being attached: in the set, but with nothing to play yet. */
  isLoading(streamId: string): boolean {
    return this.#loading.has(streamId);
  }

  /** All that can play: loaded, and not past their own end. */
  *unfinished(): IterableIterator<[string, MediaEngine]> {
    for (const entry of this.#engines) {
      if (!this.isLoading(entry[0]) && !this.finished(entry[0])) yield entry;
    }
  }

  finished(streamId: string): boolean {
    return this.#sync?.finished(streamId) ?? false;
  }

  engines(): IterableIterator<MediaEngine> {
    return this.#engines.values();
  }

  /**
   * Attaches a stream and returns the chosen engine's name. The box is kept on
   * failure when the others can go on: the UI puts the notice in it.
   * Rejects too when the stream was dropped or released while it loaded.
   */
  async attach(stream: Stream, options: AttachOptions, keepBoxOnFailure: boolean): Promise<string> {
    const factory = selectEngine(this.options.engines, stream);
    if (!factory) {
      throw playerError('engine/unsupported', `No engine can play stream "${stream.id}"`);
    }
    // A retry must reuse the box, not add another.
    let box = this.#boxes.get(stream.id);
    if (!box) {
      box = document.createElement('div');
      box.dataset['stream'] = stream.id;
      box.dataset['role'] = stream.role;
      this.options.container.appendChild(box);
      this.#boxes.set(stream.id, box);
    }

    const engine = factory.create();
    this.#engines.set(stream.id, engine);
    this.#loading.set(stream.id, engine);
    const gone = () => this.#engines.get(stream.id) !== engine;
    try {
      await engine.attach(box, stream, options);
      if (gone()) throw playerError('internal', `Stream "${stream.id}" was released while it loaded`);
    } catch (error) {
      engine.destroy();
      // By then there may be another attempt under the same id: not its engine or box.
      if (gone()) throw error;
      this.#engines.delete(stream.id);
      if (!keepBoxOnFailure) {
        box.remove();
        this.#boxes.delete(stream.id);
      }
      throw error;
    } finally {
      if (this.#loading.get(stream.id) === engine) this.#loading.delete(stream.id);
    }
    return factory.name;
  }

  /** Releases a stream that broke and leaves its box, for the notice. */
  drop(streamId: string): void {
    if (streamId === this.#masterId) {
      // Nobody left to follow, until it comes back and the sync is mounted again.
      this.#sync?.stop();
      this.#sync = null;
    }
    this.#sync?.drop(streamId);
    this.#engines.get(streamId)?.destroy();
    this.#engines.delete(streamId);
    this.#loading.delete(streamId);
  }

  mountSync(manifest: Manifest): void {
    const masterId = masterStream(manifest).id;
    const master = this.#engines.get(masterId);
    const slaves = slaveStreams(manifest)
      .map((s) => ({ id: s.id, engine: this.#engines.get(s.id) }))
      .filter((x): x is { id: string; engine: MediaEngine } => !!x.engine);
    if (!master || slaves.length === 0) return;

    this.#sync?.stop();
    this.#masterId = masterId;
    this.#sync = new Synchronizer({
      master: { id: masterId, engine: master },
      slaves,
      live: manifest.live === true,
      bus: this.options.bus,
      ...(this.options.syncProfile ? { profile: this.options.syncProfile } : {}),
    });
    this.#sync.align();
  }

  /**
   * The master first: it sets the clock the others chase. Aligning before the
   * loop starts, or the start-up lag would stay as an offset.
   */
  async play(masterId: string): Promise<void> {
    const turn = ++this.#turn;
    if (!this.isLoading(masterId)) await this.#engines.get(masterId)?.play();
    for (const [id, e] of this.unfinished()) {
      if (turn !== this.#turn) return;
      if (id !== masterId) await e.play().catch(() => {});
    }
    if (turn !== this.#turn) return;
    this.startSync();
  }

  startSync(): void {
    this.#sync?.align();
    this.#sync?.start();
  }

  pause(): void {
    this.#turn++;
    this.#sync?.stop();
    for (const e of this.#engines.values()) e.pause();
  }

  /** Snaps the slaves into place after a seek. */
  align(): void {
    this.#sync?.align();
  }

  release(): void {
    this.#turn++;
    this.#sync?.stop();
    this.#sync = null;
    for (const e of this.#engines.values()) e.destroy();
    this.#engines.clear();
    this.#loading.clear();
    for (const box of this.#boxes.values()) box.remove();
    this.#boxes.clear();
  }
}
