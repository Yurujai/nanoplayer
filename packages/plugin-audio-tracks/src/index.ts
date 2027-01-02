/**
 * Audio tracks plugin: a settings panel to choose between the content's audio
 * renditions, which is how audio description usually arrives (WCAG 1.2.5), and
 * also audio in another language. Putting the description in is the content's
 * job; letting the viewer pick it is the player's.
 *
 * The tracks come from the media, not the manifest, so the panel only appears
 * once the engine reports more than one.
 */
import {
  icon, plugins, strings,
  type AudioTrackInfo, type PluginContext, type PluginImpl, type Translate, type UiSlots,
} from '@sweetamp/core';

strings.register('es', {
  'audio.label': 'Audio',
  'audio.describes': 'audiodescripción',
  'audio.description': 'Audiodescripción',
  'audio.track': 'Pista {n}',
});
strings.register('en', {
  'audio.label': 'Audio',
  'audio.describes': 'audio description',
  'audio.description': 'Audio description',
  'audio.track': 'Track {n}',
});

/** In its own language, as the captions plugin names its tracks: "English", "español". */
function languageName(lang: string): string {
  if (!lang) return '';
  try {
    return new Intl.DisplayNames([lang], { type: 'language' }).of(lang) ?? lang;
  } catch {
    return lang;
  }
}

/**
 * The media's label, or else the language, and always saying which one is
 * described unless the label already does: a playlist naming both renditions
 * "Español" left two identical options.
 */
export function trackLabel(track: AudioTrackInfo, index: number, t: Translate): string {
  const name = track.label || languageName(track.lang) || t('audio.track', { n: String(index + 1) });
  const describes = t('audio.describes');
  if (!track.describes || name.toLowerCase().includes(describes.toLowerCase())) return name;
  return `${name} (${describes})`;
}

class AudioTracks implements PluginImpl {
  #unsubscribe: Array<() => void> = [];
  #removePanel: (() => void) | null = null;
  /** The viewer's choice, kept for when an eviction or reattach brings the default back. */
  #wanted: string | null = null;

  activate(ctx: PluginContext): void {
    const { player } = ctx;
    let ui: UiSlots | null = null;

    const choose = (id: string) => {
      this.#wanted = id;
      player.setAudioTrack(id);
    };
    const current = () => player.audioTracks.find((x) => x.id === player.audioTrack);
    /** The one with description, or without, closest to what is playing. */
    const other = () => {
      const now = current();
      const rest = player.audioTracks.filter((x) => x.describes !== (now?.describes ?? false));
      return rest.find((x) => x.lang === now?.lang) ?? rest[0];
    };

    const render = (tracks: AudioTrackInfo[]) => {
      this.#removePanel?.();
      this.#removePanel = null;
      // One track is nothing to choose from.
      if (!ui || tracks.length < 2) return;
      this.#removePanel = ui.addSettingsPanel({
        id: 'audio',
        label: ctx.t('audio.label'),
        priority: 7,
        options: tracks.map((track, i) => ({ value: track.id, label: trackLabel(track, i, ctx.t) })),
        getValue: () => player.audioTrack ?? '',
        onSelect: choose,
      });
    };

    this.#unsubscribe.push(player.on('audio:tracks', ({ tracks, active }) => {
      if (this.#wanted !== null && this.#wanted !== active && tracks.some((x) => x.id === this.#wanted)) {
        player.setAudioTrack(this.#wanted);
      }
      render(tracks);
      ui?.refresh();
    }));

    ctx.whenUi((slots) => {
      ui = slots;
      // In the bar and not only in the settings: EN 301 549 (7.3) asks for it as
      // close at hand as play.
      this.#unsubscribe.push(slots.addBarControl({
        id: 'audio-description',
        priority: 31,
        icon: () => icon.described(current()?.describes ?? false),
        label: ctx.t('audio.description'),
        pressed: () => current()?.describes ?? false,
        onActivate: () => { const to = other(); if (to) choose(to.id); },
        available: () => new Set(player.audioTracks.map((x) => x.describes)).size === 2,
      }));
      render(player.audioTracks);
    });
  }

  deactivate(): void {
    for (const off of this.#unsubscribe) off();
    this.#unsubscribe = [];
    this.#removePanel?.();
    this.#removePanel = null;
  }
}

/** Always on, since only the media knows whether it has several tracks. */
plugins.register({
  id: 'audio-tracks',
  activateWhen: (m) => m !== null,
  load: () => new AudioTracks(),
});

export { AudioTracks };
