import type { JudgementNode } from "./parsers/judgementParser";

const BASE_CUE_GAIN = 0.12;
export const DEFAULT_CUE_VOLUME = 200; // 200% volume
export const MAX_CUE_VOLUME = 600; // 600% max volume

interface ActiveVoice {
  oscillators: OscillatorNode[];
  gain: GainNode;
}

export class JudgementCuePlayer {

  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private notes: JudgementNode[] = [];
  private activeVoices = new Map<JudgementNode, ActiveVoice>();
  private timer: number | null = null;
  private enabled = false;
  private volumePercent = DEFAULT_CUE_VOLUME;
  private getTime: () => number;
  private isPaused: () => boolean;

  constructor(
    getTime: () => number,
    isPaused: () => boolean,
  ) {
    this.getTime = getTime;
    this.isPaused = isPaused;
  }

  private ensureContext(): boolean {
    if (!this.context) {
      const AudioCtx = window.AudioContext;

      if (!AudioCtx) {
        return false;
      }

      this.context = new AudioCtx();
      this.masterGain = this.context.createGain();
      this.masterGain.gain.value =
        (this.volumePercent / 100) * BASE_CUE_GAIN;
      this.masterGain.connect(this.context.destination);
    }

    if (this.context.state === "suspended") {
      void this.context.resume().catch(() => {});
    }

    return true;
  }

  public setVolume(volumePercent: number): void {
    this.volumePercent = Math.max(
      0,
      Math.min(MAX_CUE_VOLUME, volumePercent),
    );

    if (this.context && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        (this.volumePercent / 100) * BASE_CUE_GAIN,
        this.context.currentTime,
        0.015,
      );
    }
  }

  public setNotes(notes: JudgementNode[]): void {
    this.silenceAll();
    this.notes = notes;

    if (this.enabled && notes.length > 0) {
      this.startLoop();
    } else if (notes.length === 0) {
      this.stopLoop();
    }
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;

    if (enabled) {
      if (!this.ensureContext()) {
        return;
      }

      if (this.notes.length > 0) {
        this.startLoop();
      }
    } else {
      this.stopLoop();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private startLoop(): void {
    if (this.timer !== null) {
      return;
    }

    this.update();
    this.timer = window.setInterval(() => {
      this.update();
    }, 16);
  }

  private stopLoop(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }

    this.silenceAll();
  }

  private update(): void {
    if (!this.enabled || this.isPaused()) {
      this.silenceAll();
      return;
    }

    if (!this.context || !this.masterGain) {
      return;
    }

    const time = this.getTime();
    const activeNotes = new Set(
      this.notes.filter(
        (note) => note.s <= time && time < note.e,
      ),
    );

    for (const [note, voice] of this.activeVoices) {
      if (!activeNotes.has(note)) {
        this.stopVoice(voice);
        this.activeVoices.delete(note);
      }
    }

    for (const note of activeNotes) {
      if (this.activeVoices.has(note)) {
        continue;
      }

      const voice = this.startVoice(note.n);

      if (voice) {
        this.activeVoices.set(note, voice);
      }
    }
  }

  private startVoice(midiNote: number): ActiveVoice | null {
    if (!this.context || !this.masterGain) {
      return null;
    }

    const now = this.context.currentTime;
    const freq = 440 * 2 ** ((midiNote - 69) / 12);

    const voiceGain = this.context.createGain();
    voiceGain.gain.setValueAtTime(0.0001, now);
    voiceGain.gain.linearRampToValueAtTime(1.0, now + 0.01);
    voiceGain.gain.exponentialRampToValueAtTime(
      0.55,
      now + 0.14,
    );
    voiceGain.connect(this.masterGain);

    // Piano-like tone: warm sine fundamental + gentle triangle 2nd harmonic
    const fundamental = this.context.createOscillator();
    fundamental.type = "sine";
    fundamental.frequency.setValueAtTime(freq, now);
    fundamental.connect(voiceGain);

    const harmonic = this.context.createOscillator();
    const harmonicGain = this.context.createGain();
    harmonic.type = "triangle";
    harmonic.frequency.setValueAtTime(freq * 2, now);
    harmonicGain.gain.setValueAtTime(0.28, now);
    harmonicGain.gain.exponentialRampToValueAtTime(
      0.06,
      now + 0.18,
    );
    harmonic.connect(harmonicGain);
    harmonicGain.connect(voiceGain);

    fundamental.start(now);
    harmonic.start(now);

    return {
      oscillators: [fundamental, harmonic],
      gain: voiceGain,
    };
  }

  private stopVoice(voice: ActiveVoice): void {
    const context = this.context;

    if (!context) {
      for (const osc of voice.oscillators) {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // Oscillator may already be stopped
        }
      }

      voice.gain.disconnect();
      return;
    }

    const now = context.currentTime;
    const release = 0.04;

    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setTargetAtTime(0.0001, now, release / 3);

    for (const osc of voice.oscillators) {
      try {
        osc.stop(now + release);
      } catch {
        // Oscillator may already be stopped
      }
    }

    window.setTimeout(() => {
      for (const osc of voice.oscillators) {
        osc.disconnect();
      }

      voice.gain.disconnect();
    }, (release + 0.05) * 1000);
  }

  private silenceAll(): void {
    for (const voice of this.activeVoices.values()) {
      this.stopVoice(voice);
    }

    this.activeVoices.clear();
  }

  public dispose(): void {
    this.enabled = false;
    this.stopLoop();
    this.notes = [];
    this.masterGain?.disconnect();
    this.masterGain = null;

    if (this.context && this.context.state !== "closed") {
      void this.context.close();
    }

    this.context = null;
  }

}
