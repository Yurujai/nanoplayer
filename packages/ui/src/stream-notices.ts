import type { Player, PlayerError, Translate } from '@sweetamp/core';

export interface StreamNoticesContext {
  player: Player;
  t: Translate;
  announce(message: string): void;
  /** Moves the player's stream boxes into the stage, where the notices go. */
  collectStreams(): void;
}

/**
 * The notice over a recorded video the rest go on without, in its own box so
 * the others stay visible, with its own retry.
 */
export class StreamNotices {
  readonly #notices = new Map<string, HTMLElement>();
  readonly #unsubscribe: Array<() => void>;

  constructor(private readonly ctx: StreamNoticesContext) {
    const { player } = ctx;
    const show = (stream: string, error: PlayerError) => this.#show(stream, error);
    this.#unsubscribe = [
      player.on('stream:unavailable', ({ stream, error }) => show(stream, error)),
      player.on('stream:available', ({ stream }) => this.#remove(stream)),
      // The player takes the boxes with it.
      player.on('engine:detach', () => this.#notices.clear()),
      player.on('engine:attach:fail', () => this.#notices.clear()),
    ];
    // The controls may arrive after the videos.
    for (const [stream, error] of player.unavailableStreams) show(stream, error);
  }

  #show(stream: string, error: PlayerError): void {
    const { player, t } = this.ctx;
    this.ctx.collectStreams();
    const name = player.manifest?.streams.find((s) => s.id === stream)?.label;
    const text = name ? t('ui.error.streamNamed', { name }) : t('ui.error.stream');
    this.ctx.announce(text);

    const existing = this.#notices.get(stream);
    if (existing) {
      existing.querySelector('button')?.removeAttribute('aria-disabled');
      return;
    }
    const box = [...player.container.querySelectorAll<HTMLElement>('[data-stream]')]
      .find((el) => el.dataset['stream'] === stream);
    if (!box) return;

    const doc = box.ownerDocument;
    const layer = doc.createElement('div');
    layer.className = 'sa__missing';
    const message = doc.createElement('p');
    message.textContent = text;
    layer.append(message);
    if (error.retryable) {
      const retry = doc.createElement('button');
      retry.type = 'button';
      retry.className = 'sa__error-retry';
      retry.textContent = t('ui.error.retry');
      // There can be several on screen.
      if (name) retry.setAttribute('aria-label', `${t('ui.error.retry')}: ${name}`);
      const stop = (ev: Event) => ev.stopPropagation();
      // Or the click would also pause the video behind, and two go full screen.
      retry.addEventListener('dblclick', stop);
      retry.addEventListener('click', (ev) => {
        stop(ev);
        if (retry.getAttribute('aria-disabled') === 'true') return;
        // Not `disabled`, which would drop the keyboard focus.
        retry.setAttribute('aria-disabled', 'true');
        void player.retryStream(stream);
      });
      layer.append(retry);
    }
    box.append(layer);
    this.#notices.set(stream, layer);
  }

  #remove(stream: string): void {
    const layer = this.#notices.get(stream);
    if (!layer) return;
    // Its button goes: keep focus in the player, not on <body>.
    if (layer.contains(layer.ownerDocument.activeElement)) this.ctx.player.container.focus();
    layer.remove();
    this.#notices.delete(stream);
  }

  destroy(): void {
    for (const off of this.#unsubscribe) off();
    for (const layer of this.#notices.values()) layer.remove();
    this.#notices.clear();
  }
}
