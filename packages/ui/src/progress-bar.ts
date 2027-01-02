import {
  formatTime, spokenTime,
  type Player, type TimelineImage, type TimelineMarkerDecl, type TimelinePreviewDecl, type Translate,
} from '@sweetamp/core';
import { createRange, Listeners } from './dom.js';

/**
 * Minimum DVR window worth showing a bar for, in seconds. Below it there is
 * nothing to scrub through, and a control that leads nowhere is noise.
 */
const MIN_DVR_WINDOW = 30;
/** Smaller than this, a thumbnail shows nothing recognisable. */
const MIN_THUMB_SCALE = 0.45;
const STEP = 0.001;
/** What one press of an arrow on the bar moves, as the player's own shortcut. */
const NUDGE_SECONDS = 5;

interface Segment { start: number; end: number; label: string }

/**
 * The position bar and the readouts next to it: time, the current segment
 * (chapter) and, in a live stream, the live badge.
 *
 * It paints one of three things: the content, an intro/outro (the bar hides:
 * it belongs to the content, and during the outro hiding it is also what stops
 * dragging it forward), or a live stream's DVR window.
 */
export class ProgressBar {
  /** The row with the slider, the segment marks and the hover label. */
  readonly row: HTMLElement;
  readonly time: HTMLElement;
  readonly segment: HTMLElement;
  /** The time in two parts, so a narrow player can drop the total and keep "0:42". */
  readonly #timeNow: HTMLElement;
  readonly #timeTotal: HTMLElement;
  readonly #range: HTMLInputElement;
  readonly #marks: HTMLElement;
  readonly #tip: HTMLElement;
  readonly #listeners = new Listeners();
  readonly #markers = new Map<string, readonly TimelineMarkerDecl[]>();
  readonly #previews = new Map<string, TimelinePreviewDecl>();
  #segments: Segment[] = [];
  /** Duration the segments were laid out for: they are rebuilt only when it changes. */
  #segmentsFor = -1;
  #dragging = false;
  /** Closed with Escape: it stays closed until the pointer leaves. */
  #tipDismissed = false;
  /** The bar's position as last painted, and where the viewer is taking it. */
  #painted = 0;
  #target: number | null = null;
  /** Count down to the end instead of up from the start. */
  remaining = false;
  /** Seconds left in the intro or outro, from `chain:time`. */
  #bumperLeft: number | null = null;

  constructor(
    private readonly doc: Document,
    private readonly player: Player,
    private readonly t: Translate,
    /** Called when the live badge is used, so the bar stays visible. */
    private readonly onUse: () => void,
    /** Called when the bar is dragged somewhere: from the keyboard it speaks for itself. */
    private readonly onDrag: () => void = () => {},
  ) {
    this.row = doc.createElement('div');
    this.row.className = 'sa__row sa__row--progress';
    this.#range = createRange(doc, t('ui.progress'), 0, 1, STEP);
    // Marks and hover label are visual: a screen reader gets the segment from
    // the slider's aria-valuetext, which is where its focus is.
    this.#marks = doc.createElement('div');
    this.#marks.className = 'sa__marks';
    this.#marks.setAttribute('aria-hidden', 'true');
    this.#tip = doc.createElement('div');
    this.#tip.className = 'sa__tip';
    this.#tip.setAttribute('aria-hidden', 'true');
    this.#tip.hidden = true;
    this.row.append(this.#range, this.#marks, this.#tip);

    this.time = doc.createElement('span');
    this.time.className = 'sa__time';
    this.#timeNow = doc.createElement('span');
    this.#timeTotal = doc.createElement('span');
    this.#timeTotal.className = 'sa__time-total';
    this.time.append(this.#timeNow, this.#timeTotal);
    // Already spoken through the slider's aria-valuetext; repeating it in a live
    // region would be a constant, unbearable drip.
    this.time.setAttribute('aria-hidden', 'true');

    // Not hidden from screen readers like the time: it does not change every
    // second, and it is the only way to know the chapter without going to the bar.
    this.segment = doc.createElement('span');
    this.segment.className = 'sa__segment';

    // `input` while dragging, `change` on release: seeking on every pixel would
    // be a storm of seeks.
    this.#listeners.on(this.#range, 'pointerdown', () => { this.#dragging = true; });
    // Pressed and let go without moving, there is no `change` to end the drag,
    // and the bar stayed frozen (test: "a press that moves nothing").
    const release = () => {
      if (!this.#dragging || this.#target !== null) return;
      this.#dragging = false;
      this.render();
    };
    for (const type of ['pointerup', 'pointercancel']) {
      this.#listeners.on(doc, type, () => { setTimeout(release); }, true);
    }
    this.#listeners.on(this.#range, 'input', () => this.#preview());
    this.#listeners.on(this.#range, 'change', () => this.#commit());
    this.#listeners.on(this.#range, 'keydown', () => { this.#dragging = false; });
    this.#listeners.on(this.#range, 'pointermove', (ev: PointerEvent) => this.#hover(ev));
    // The row and not the bar: the label is in it, and can be pointed at too.
    this.#listeners.on(this.row, 'pointerleave', () => {
      this.#tip.hidden = true;
      this.#tipDismissed = false;
    });
    // Anywhere on the page: what the pointer opened has no focus of its own.
    this.#listeners.on(doc, 'keydown', (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape' || this.#tip.hidden) return;
      this.#tip.hidden = true;
      this.#tipDismissed = true;
    }, true);
  }

  /** Marks named segments on the bar. Times come in media time, as in the manifest. */
  setMarkers(id: string, markers: readonly TimelineMarkerDecl[]): () => void {
    this.#markers.set(id, markers);
    this.#segmentsFor = -1;
    this.render();
    return () => {
      this.#markers.delete(id);
      this.#segmentsFor = -1;
      this.render();
    };
  }

  /** Pictures over the hover time, from whoever has them. */
  setPreview(decl: TimelinePreviewDecl): () => void {
    this.#previews.set(decl.id, decl);
    return () => { this.#previews.delete(decl.id); };
  }

  setBumperTime(current: number, duration: number): void {
    this.#bumperLeft = Number.isFinite(duration) ? Math.max(0, duration - current) : null;
    this.render();
  }

  resetBumperTime(): void {
    this.#bumperLeft = null;
  }

  render(): void {
    if (this.#dragging) return;
    if (this.player.manifest?.live) this.#renderLive();
    else if (this.player.phase !== 'main') this.#renderBumper();
    else this.#renderContent();
  }

  destroy(): void {
    this.#listeners.removeAll();
  }

  #renderContent(): void {
    const p = this.player;
    this.row.hidden = false;
    const d = p.duration || 0;
    const t = p.currentTime;
    const frac = d > 0 ? Math.min(1, t / d) : 0;
    this.#paint(frac);
    this.#layOutSegments(d);
    this.#describe(t);

    const buffered = p.master?.buffered;
    if (buffered && buffered.length > 0 && d > 0) {
      const end = p.toVisibleTime(buffered.end(buffered.length - 1));
      this.#range.style.setProperty('--sa-buffered', `${Math.min(100, (end / d) * 100)}%`);
    }
  }

  #renderBumper(): void {
    this.row.hidden = true;
    this.segment.textContent = '';
    const name = this.t(this.player.phase === 'intro' ? 'ui.chain.intro' : 'ui.chain.outro');
    // The bumper's engine is not exposed; its time arrives through `chain:time`,
    // and until it does only the name is shown.
    this.#setTime(this.#bumperLeft === null ? name : `${name} · ${formatTime(this.#bumperLeft)}`);
  }

  /**
   * The bar spans **the DVR window** —what the server still keeps—, not a
   * duration, which a live stream does not have. Painting the window as a
   * duration once showed "0:01 / 0:02", which looked like a two-second video.
   */
  #renderLive(): void {
    const p = this.player;
    const window = p.dvrWindow;
    const useful = window >= MIN_DVR_WINDOW;
    this.row.hidden = !useful;
    if (useful) {
      const behind = p.behindLive;
      const frac = Math.max(0, Math.min(1, 1 - behind / window));
      this.#paint(frac);
      this.#range.setAttribute('aria-label', this.t('ui.live.window'));
      this.#range.setAttribute('aria-valuetext', p.atLiveEdge
        ? this.t('ui.live.badge')
        : this.t('ui.live.behindBy', { time: spokenTime(behind, this.t.lang) }));
    }
    // `live: true` does not mean someone is broadcasting: before the event
    // starts there must be no LIVE badge over an empty screen, nor a "−0:00"
    // behind an edge that does not exist.
    const onAir = p.liveStatus === 'live';
    this.#setTime(!onAir || p.atLiveEdge ? '' : `−${formatTime(p.behindLive)}`);
    this.#renderBadge(onAir);
  }

  /**
   * The live badge is **a button, not a label**: lit, it says "you are at the
   * edge"; unlit, "you are behind", and pressing it takes you back. A fixed
   * "LIVE" while showing something from five minutes ago breeds distrust.
   */
  #renderBadge(visible: boolean): void {
    let badge = this.time.parentElement?.querySelector<HTMLButtonElement>('.sa__live') ?? null;
    if (!visible) {
      badge?.remove();
      return;
    }
    if (!badge) {
      badge = this.doc.createElement('button');
      badge.type = 'button';
      badge.className = 'sa__live';
      badge.addEventListener('click', () => {
        this.player.seekToLive();
        this.onUse();
      });
      this.time.before(badge);
    }
    const atEdge = this.player.atLiveEdge;
    badge.textContent = atEdge ? this.t('ui.live.badge') : this.t('ui.live.goTo');
    badge.classList.toggle('sa__live--behind', !atEdge);
    badge.disabled = atEdge;
    badge.setAttribute('aria-label', atEdge
      ? this.t('ui.live.badge')
      : this.t('ui.live.goToBehindBy', { time: spokenTime(this.player.behindLive, this.t.lang) }));
  }

  /** Time, segment and spoken position for `t`: "12 minutes and 15 seconds, First law". */
  #describe(t: number): void {
    const label = this.#segmentAt(t);
    const spoken = spokenTime(t, this.t.lang);
    this.#range.setAttribute('aria-valuetext', label ? `${spoken}, ${label}` : spoken);
    const d = this.player.duration;
    this.#setTime(
      this.remaining ? `−${formatTime(Math.max(0, (d || 0) - t))}` : formatTime(t),
      ` / ${formatTime(d)}`,
    );
    this.segment.textContent = label ?? '';
  }

  #setTime(now: string, total = ''): void {
    if (this.#timeNow.textContent !== now) this.#timeNow.textContent = now;
    if (this.#timeTotal.textContent !== total) this.#timeTotal.textContent = total;
  }

  #paint(frac: number): void {
    this.#range.value = String(frac);
    this.#painted = Number(this.#range.value);
    this.#range.style.setProperty('--sa-progress', `${frac * 100}%`);
  }

  /**
   * An arrow key, or a screen reader's "increase", moves the slider by one step:
   * a thousandth of the video, too little to change the time it speaks, so it
   * seemed to do nothing. One step means five seconds instead.
   */
  #aim(): number {
    const value = Number(this.#range.value);
    const moved = value - this.#painted;
    const span = this.player.manifest?.live ? this.player.dvrWindow : this.player.duration;
    if (this.#dragging || moved === 0 || Math.abs(moved) > STEP * 1.5 || !(span > 0)) return value;
    const from = this.player.manifest?.live
      ? 1 - this.player.behindLive / span : this.player.currentTime / span;
    return Math.min(1, Math.max(0, from + Math.sign(moved) * (NUDGE_SECONDS / span)));
  }

  #preview(): void {
    const frac = this.#aim();
    this.#target = frac;
    this.#paint(frac);
    if (!this.player.manifest?.live) {
      // A hair under a whole second would be spoken as the one before.
      this.#describe(Math.round(frac * (this.player.duration || 0) * 1000) / 1000);
    }
  }

  /** The position as a screen reader should say it. */
  get spoken(): string {
    return this.#range.getAttribute('aria-valuetext') ?? '';
  }

  #commit(): void {
    if (this.#dragging) this.onDrag();
    this.#dragging = false;
    const p = this.player;
    const frac = this.#target ?? Number(this.#range.value);
    this.#target = null;
    if (p.manifest?.live) {
      // In a live stream 100 % is the edge.
      p.seek(Math.max(0, p.liveEdge - (1 - frac) * p.dvrWindow));
      return;
    }
    p.seek(frac * (p.duration || 0));
  }

  #hover(ev: PointerEvent): void {
    const box = this.#range.getBoundingClientRect();
    if (box.width <= 0 || this.#tipDismissed) return;
    const frac = Math.min(1, Math.max(0, (ev.clientX - box.left) / box.width));
    const text = this.#tipText(frac);
    if (text === null) {
      this.#tip.hidden = true;
      return;
    }
    const image = this.player.manifest?.live ? null : this.#imageAt(frac * (this.player.duration || 0));
    const label = this.doc.createElement('span');
    label.textContent = text;
    const thumb = image ? this.#thumb(image) : null;
    this.#tip.replaceChildren(...(thumb ? [thumb] : []), label);
    this.#tip.hidden = false;
    if (thumb) this.#fitThumb(thumb);
    // Clamped by its own width, so a picture does not overflow the player's sides.
    const half = this.#tip.offsetWidth / 2;
    const x = frac * box.width;
    this.#tip.style.left = `${Math.min(box.width - half, Math.max(half, x))}px`;
  }

  #imageAt(visible: number): TimelineImage | null {
    const media = this.player.toMediaTime(visible);
    for (const preview of this.#previews.values()) {
      const image = preview.imageAt(media);
      if (image) return image;
    }
    return null;
  }

  /**
   * In a short player the picture ran off the top: it is scaled down to the
   * room above the bar, and left out when that would make it a postage stamp.
   */
  #fitThumb(thumb: HTMLElement): void {
    const root = this.row.closest('.sa');
    if (!root) return;
    const room = this.#tip.getBoundingClientRect().bottom - root.getBoundingClientRect().top - 8;
    const tall = this.#tip.getBoundingClientRect().height;
    if (tall <= room || tall <= 0) return;
    const label = tall - thumb.getBoundingClientRect().height;
    const scale = (room - label) / thumb.getBoundingClientRect().height;
    if (scale < MIN_THUMB_SCALE) thumb.remove();
    else thumb.style.zoom = String(scale);
  }

  /** A sprite region as a background, so one sheet serves many points. */
  #thumb(image: TimelineImage): HTMLElement {
    const thumb = this.doc.createElement('span');
    thumb.className = 'sa__thumb';
    thumb.style.backgroundImage = `url("${image.url.replace(/"/g, '%22')}")`;
    if (image.width && image.height) {
      thumb.style.width = `${image.width}px`;
      thumb.style.height = `${image.height}px`;
      thumb.style.backgroundPosition = `-${image.x ?? 0}px -${image.y ?? 0}px`;
    } else {
      thumb.classList.add('sa__thumb--whole');
    }
    return thumb;
  }

  /**
   * The time under the pointer, before committing to a seek. Live, the bar is
   * the DVR window and the time is how far behind the edge that point is.
   */
  #tipText(frac: number): string | null {
    const p = this.player;
    if (p.manifest?.live) {
      if (p.dvrWindow < MIN_DVR_WINDOW) return null;
      const behind = (1 - frac) * p.dvrWindow;
      return behind < 1 ? this.t('ui.live.badge') : `−${formatTime(behind)}`;
    }
    const d = p.duration || 0;
    if (!(d > 0)) return null;
    const t = frac * d;
    const label = this.#segmentAt(t);
    return label ? `${formatTime(t)} · ${label}` : formatTime(t);
  }

  #segmentAt(t: number): string | null {
    this.#layOutSegments(this.player.duration || 0);
    return this.#segments.find((s) => t >= s.start && t < s.end)?.label ?? null;
  }

  /**
   * Segments in visible time, without those the trim leaves out. A segment
   * with no end runs to the next one from the same plugin, or to the end: that
   * is how chapters are written by hand.
   */
  #layOutSegments(duration: number): void {
    if (duration === this.#segmentsFor) return;
    this.#segmentsFor = duration;
    const p = this.player;
    const limit = duration || Infinity;
    this.#segments = [];
    for (const list of this.#markers.values()) {
      const sorted = [...list].sort((a, b) => a.start - b.start);
      sorted.forEach((m, i) => {
        const end = m.end ?? sorted[i + 1]?.start ?? Infinity;
        const start = p.toVisibleTime(m.start);
        const visibleEnd = Math.min(limit, p.toVisibleTime(end));
        if (visibleEnd > start) this.#segments.push({ start, end: visibleEnd, label: m.label });
      });
    }
    this.#marks.textContent = '';
    if (!(duration > 0)) return;
    for (const { start } of this.#segments) {
      if (start <= 0) continue;
      const mark = this.doc.createElement('span');
      mark.className = 'sa__mark';
      mark.style.left = `${(start / duration) * 100}%`;
      this.#marks.appendChild(mark);
    }
  }
}
