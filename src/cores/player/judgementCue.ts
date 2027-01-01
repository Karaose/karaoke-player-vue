import { Synthetizer } from "spessasynth_lib";
import { DirectoryManager } from "../managers/directory_manager";
import { SettingsManager } from "../managers/settings_manager";
import type { JudgementNode } from "./parsers/judgementParser";
import {
  parsePianoInstrument,
  restorePianoInstrument,
} from "./pianoInstruments";

const BASE_OSCILLATOR_GAIN = 0.12;
const BASE_SYNTH_GAIN = 0.5;
const CUE_CHANNEL = 0;

export const DEFAULT_CUE_VOLUME = 200; // 200% volume
export const MAX_CUE_VOLUME = 1000; // 1000% max volume

interface ActiveVoice {
  oscillators: OscillatorNode[];
  gain: GainNode;
}

export class JudgementCuePlayer {

  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private synth: Synthetizer | null = null;
  private synthReady = false;
  private synthLoadId = 0;
  private loadedSoundfontName: string | null | undefined = undefined;
  private instrument = { bank: 0, program: 0 };
  private notes: JudgementNode[] = [];
  private activeSynthNotes = new Set<JudgementNode>();
  private activeVoices = new Map<JudgementNode, ActiveVoice>();
  private timer: number | null = null;
  private enabled = false;
  private disposed = false;
  private volumePercent = DEFAULT_CUE_VOLUME;
  private getTime: () => number;
  private isPaused: () => boolean;

  constructor(
    getTime: () => number,
    isPaused: () => boolean,
  ) {
    this.getTime = getTime;
    this.isPaused = isPaused;
    this.instrument = parsePianoInstrument(
      SettingsManager.instance().getPianoCueInstrument(),
    );
  }

  private getGainValue(): number {
    const base = this.synthReady ? BASE_SYNTH_GAIN : BASE_OSCILLATOR_GAIN;

    return (this.volumePercent / 100) * base;
  }

  private updateMasterGain(): void {
    if (!this.context || !this.masterGain) {
      return;
    }

    this.masterGain.gain.setTargetAtTime(
      this.getGainValue(),
      this.context.currentTime,
      0.015,
    );
  }

  private ensureContext(): boolean {
    if (!this.context) {
      const AudioCtx = window.AudioContext;

      if (!AudioCtx) {
        return false;
      }

      this.context = new AudioCtx();
      this.masterGain = this.context.createGain();
      this.masterGain.gain.value = this.getGainValue();
      this.masterGain.connect(this.context.destination);
    }

    if (this.context.state === "suspended") {
      void this.context.resume().catch(() => {});
    }

    return true;
  }

  private async ensureSynth(): Promise<void> {
    if (this.disposed || !this.ensureContext() || !this.context || !this.masterGain) {
      return;
    }

    const soundfontName =
      SettingsManager.instance().getSettingsSoundfontFile();

    if (this.synth && this.loadedSoundfontName === soundfontName) {
      return;
    }

    const loadId = ++this.synthLoadId;
    this.loadedSoundfontName = soundfontName;
    this.synthReady = false;
    this.synth = null;

    try {
      let sfontBuffer: ArrayBuffer | null = null;

      if (soundfontName) {
        sfontBuffer =
          await DirectoryManager.instance().readSoundfont(
            soundfontName,
          );
      }

      if (!sfontBuffer) {
        sfontBuffer = await (
          await fetch("SGM.sf3")
        ).arrayBuffer();
      }

      if (this.disposed || loadId !== this.synthLoadId || !this.context || !this.masterGain) {
        return;
      }

      await this.context.audioWorklet.addModule(
        "worklet_processor.min.js",
      );

      if (this.disposed || loadId !== this.synthLoadId || !this.context || !this.masterGain) {
        return;
      }

      const synth = new Synthetizer(
        this.masterGain as unknown as AudioDestinationNode,
        sfontBuffer,
      );
      await synth.isReady;

      if (this.disposed || loadId !== this.synthLoadId) {
        return;
      }

      this.silenceAll();
      this.synth = synth;
      this.synthReady = true;
      this.applyInstrument();
      this.updateMasterGain();
    } catch (error) {
      if (loadId === this.synthLoadId) {
        console.warn(
          "Could not load soundfont for piano cue; using oscillator fallback:",
          error,
        );
        this.synth = null;
        this.synthReady = false;
        this.updateMasterGain();
      }
    }
  }

  private applyInstrument(): void {
    if (!this.synth || !this.synthReady) {
      return;
    }

    this.synth.controllerChange(
      CUE_CHANNEL,
      0,
      this.instrument.bank,
      true,
    );
    this.synth.programChange(
      CUE_CHANNEL,
      this.instrument.program,
    );
  }

  public setInstrument(patch: string): void {
    this.instrument = parsePianoInstrument(
      restorePianoInstrument(patch),
    );
    this.applyInstrument();
  }

  public reloadSoundfont(): void {
    this.loadedSoundfontName = undefined;

    if (this.enabled) {
      void this.ensureSynth();
    }
  }

  public setVolume(volumePercent: number): void {
    this.volumePercent = Math.max(
      0,
      Math.min(MAX_CUE_VOLUME, volumePercent),
    );

    this.updateMasterGain();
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

      void this.ensureSynth();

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

    if (this.synth && this.synthReady) {
      for (const note of this.activeSynthNotes) {
        if (!activeNotes.has(note)) {
          this.synth.noteOff(CUE_CHANNEL, note.n);
        }
      }

      for (const note of activeNotes) {
        if (!this.activeSynthNotes.has(note)) {
          this.applyInstrument();
          this.synth.noteOn(CUE_CHANNEL, note.n, 96);
        }
      }

      this.activeSynthNotes = activeNotes;
      return;
    }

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
    if (this.synth) {
      this.synth.stopAll(true);
    }

    this.activeSynthNotes.clear();

    for (const voice of this.activeVoices.values()) {
      this.stopVoice(voice);
    }

    this.activeVoices.clear();
  }

  public dispose(): void {
    this.disposed = true;
    this.enabled = false;
    this.stopLoop();
    this.notes = [];
    this.synth = null;
    this.synthReady = false;
    this.masterGain?.disconnect();
    this.masterGain = null;

    if (this.context && this.context.state !== "closed") {
      void this.context.close();
    }

    this.context = null;
  }

}
