import type { Player } from '@sweetamp/core';

/** What a voice says per second at its normal speed, roughly. */
const CHARACTERS_PER_SECOND = 14;
const FASTEST = 2;
/** What is left of the video's volume under the voice. */
const DUCKED = 0.2;

const synth = (): SpeechSynthesis | null =>
  (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null);

/** Whether the browser can speak at all; it may still have no voices installed. */
export const canSpeak = (): boolean => synth() !== null;

/** As one line, without the WebVTT markup. */
export function cueText(cues: readonly TextTrackCue[]): string {
  return cues
    .map((cue) => {
      const vtt = cue as VTTCue & { getCueAsHTML?: () => DocumentFragment };
      return vtt.getCueAsHTML?.().textContent ?? vtt.text ?? '';
    })
    .join(' ').replace(/\s+/g, ' ').trim();
}

/**
 * Cues spoken with the device's own voice, hurried just enough to end before
 * the next one. Each replaces the one before: queued, they would fall behind
 * the picture. The video goes quieter meanwhile, except on iPhone, where a page
 * cannot change the volume.
 */
export class Speaker {
  /** Also keeps it alive: Chrome forgets to say when one nobody holds has ended. */
  #current: SpeechSynthesisUtterance | null = null;
  #timer: ReturnType<typeof setTimeout> | undefined;
  /** Something was left unsaid because the voices had not loaded. */
  #missed = false;
  readonly #stopListening: () => void;

  constructor(private readonly player: Player, onVoices: () => void) {
    const unsubscribe = player.on('volumechange', () => { if (this.#current) this.#duck(); });
    // Chrome starts loading its voices when first asked, and gives none until then.
    const voice = synth();
    const loaded = () => {
      if (!this.#missed || voice?.getVoices().length === 0) return;
      this.#missed = false;
      onVoices();
    };
    voice?.getVoices();
    voice?.addEventListener?.('voiceschanged', loaded);
    this.#stopListening = () => {
      unsubscribe();
      voice?.removeEventListener?.('voiceschanged', loaded);
    };
  }

  /** False when there is nothing to speak with, for whoever has another way to say it. */
  say(cues: readonly TextTrackCue[], lang: string): boolean {
    const voice = synth();
    if (!voice || voice.getVoices().length === 0) {
      this.#missed = true;
      return false;
    }
    const text = cueText(cues);
    // A cue that ends lets its sentence finish.
    if (!text || this.player.paused) return true;
    const room = (Math.max(...cues.map((c) => c.endTime)) - this.player.toMediaTime(this.player.currentTime))
      / (this.player.playbackRate || 1);
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = lang;
    speech.volume = this.player.muted ? 0 : this.player.volume;
    speech.rate = room > 0 ? Math.min(FASTEST, Math.max(1, text.length / CHARACTERS_PER_SECOND / room)) : 1;
    // The one it replaces ends after this one starts: only the current one counts.
    speech.onend = speech.onerror = () => { if (this.#current === speech) this.#finish(); };
    voice.cancel();
    this.#current = speech;
    this.#duck();
    // Should the browser never say it ended, the video must not stay quiet.
    clearTimeout(this.#timer);
    this.#timer = setTimeout(speech.onend as () => void, 3000 + (text.length / CHARACTERS_PER_SECOND / speech.rate) * 2000);
    voice.speak(speech);
    return true;
  }

  /** iOS only speaks after speaking once from a tap: call it from the viewer's choice. */
  unlock(): void {
    synth()?.speak(new SpeechSynthesisUtterance(''));
  }

  stop(): void {
    synth()?.cancel();
    this.#finish();
  }

  destroy(): void {
    this.#stopListening();
    if (this.#current) this.stop();
  }

  /** On the engine and not the player: the viewer's volume has not changed. */
  #duck(): void {
    this.player.master?.setVolume(this.player.volume * DUCKED);
  }

  #finish(): void {
    clearTimeout(this.#timer);
    if (!this.#current) return;
    this.#current = null;
    this.player.master?.setVolume(this.player.volume);
  }
}
