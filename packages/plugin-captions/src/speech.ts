import type { Player } from '@sweetamp/core';

const SLOWEST_MS_PER_CHARACTER = 200;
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

/** Chrome on a Mac takes the first by name for US English: Albert, a joke voice. */
function plainVoice(voices: readonly SpeechSynthesisVoice[], lang: string): SpeechSynthesisVoice | null {
  if (!/^en(-us)?$/i.test(lang) || voices.some((v) => v.default && /^en/i.test(v.lang))) return null;
  return voices.find((v) => v.name === 'Samantha') ?? null;
}

/**
 * Cues spoken with the device's own voice and never hurried: each browser takes
 * `rate` its own way, and a little in one is gibberish in another.
 * see docs/browser-quirks.md#speech
 *
 * A sentence is let finish, and of those that come meanwhile only the last is
 * said, so the voice is never more than one behind the picture. The video goes quieter meanwhile, except on iPhone, where a page
 * cannot change the volume.
 */
export class Speaker {
  /** Also keeps it alive: Chrome forgets to say when one nobody holds has ended. */
  #current: SpeechSynthesisUtterance | null = null;
  #next: SpeechSynthesisUtterance | null = null;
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
    if (!text || this.player.paused || text === this.#current?.text || text === this.#next?.text) return true;
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = lang;
    speech.voice = plainVoice(voice.getVoices(), lang);
    if (this.#current) this.#next = speech;
    else this.#speak(voice, speech);
    return true;
  }

  #speak(voice: SpeechSynthesis, speech: SpeechSynthesisUtterance): void {
    // Stopped, it ends after the next one has started: only the current one counts.
    speech.onend = speech.onerror = () => { if (this.#current === speech) this.#finish(); };
    speech.volume = this.player.muted ? 0 : this.player.volume;
    this.#current = speech;
    this.#duck();
    // Should the browser never say it ended, the video must not stay quiet.
    clearTimeout(this.#timer);
    this.#timer = setTimeout(speech.onend as () => void, 3000 + speech.text.length * SLOWEST_MS_PER_CHARACTER);
    voice.speak(speech);
  }

  /** iOS only speaks after speaking once from a tap: call it from the viewer's choice. */
  unlock(): void {
    synth()?.speak(new SpeechSynthesisUtterance(''));
  }

  stop(): void {
    this.#next = null;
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
    const next = this.#next;
    this.#next = null;
    const voice = synth();
    if (next && voice) this.#speak(voice, next);
    else this.player.master?.setVolume(this.player.volume);
  }
}
