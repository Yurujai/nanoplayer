import type { Player } from '@sweetamp/core';

/** What a voice says per second at its normal speed, roughly. */
const CHARACTERS_PER_SECOND = 14;
const FASTEST = 2;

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
 * the picture.
 */
export class Speaker {
  constructor(private readonly player: Player) {}

  /** False when there is nothing to speak with, for whoever has another way to say it. */
  say(cues: readonly TextTrackCue[], lang: string): boolean {
    const voice = synth();
    if (!voice || voice.getVoices().length === 0) return false;
    const text = cueText(cues);
    // A cue that ends lets its sentence finish.
    if (!text || this.player.paused) return true;
    const room = (Math.max(...cues.map((c) => c.endTime)) - this.player.toMediaTime(this.player.currentTime))
      / (this.player.playbackRate || 1);
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = lang;
    speech.volume = this.player.muted ? 0 : this.player.volume;
    speech.rate = room > 0 ? Math.min(FASTEST, Math.max(1, text.length / CHARACTERS_PER_SECOND / room)) : 1;
    voice.cancel();
    voice.speak(speech);
    return true;
  }

  /** iOS only speaks after speaking once from a tap: call it from the viewer's choice. */
  unlock(): void {
    synth()?.speak(new SpeechSynthesisUtterance(''));
  }

  stop(): void {
    synth()?.cancel();
  }
}
