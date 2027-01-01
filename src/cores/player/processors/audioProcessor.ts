import type { IKaraokePlayerProcessor } from "../obj/interfaces";
import type { Song } from "../obj/song";
import globalEvent from "src/cores/global_events";
import { SettingsManager } from "src/cores/managers/settings_manager";

/**
 * Plays decoded audio PCM directly through Web Audio (AudioBufferSourceNode)
 * so playback, seek position, and judgement cues share the exact same decoder
 * and sample-accurate clock as karaose-editor with zero HTML5 <audio> drift.
 */
export class KaraokePlayerAudioProcessor implements IKaraokePlayerProcessor {
  private song: Song | null = null;
  private context: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private source: AudioBufferSourceNode | null = null;
  private decoded: AudioBuffer | null = null;
  private isPlaying = false;
  private isPaused = false;
  private muted = false;
  private volume = 1;
  private speed = 1;
  private offsetTime = 0;
  private startedAt = 0;

  async processSong(song: Song): Promise<Song> {
    this.cleanup();
    const buffer = song.getFileBuffer();

    if (!buffer || buffer.byteLength === 0) {
      throw new Error("Song audio is empty or missing");
    }

    this.song = song;
    this.speed = 1;
    this.offsetTime = 0;

    const AudioCtx = window.AudioContext;

    if (!AudioCtx) {
      throw new Error("Web Audio API is not supported in this environment");
    }

    const context = new AudioCtx();
    const gainNode = context.createGain();
    this.volume = SettingsManager.instance().getSongVolume() / 100;
    gainNode.gain.value = this.muted ? 0 : this.volume;
    gainNode.connect(context.destination);

    this.context = context;
    this.gainNode = gainNode;

    try {
      const bytes =
        buffer instanceof ArrayBuffer
          ? new Uint8Array(buffer)
          : new Uint8Array(
              (buffer as Uint8Array).buffer,
              (buffer as Uint8Array).byteOffset,
              (buffer as Uint8Array).byteLength,
            );
      const copy = new Uint8Array(bytes).buffer;
      const decoded = await context.decodeAudioData(copy);

      if (this.context !== context) {
        throw new Error("Audio loading cancelled");
      }

      if (!Number.isFinite(decoded.duration) || decoded.duration <= 0) {
        throw new Error("Decoded audio duration is invalid");
      }

      this.decoded = decoded;

      return song;
    } catch (error) {
      this.cleanup();
      throw error;
    }
  }

  private startSourceAt(offset: number): void {
    if (!this.context || !this.decoded || !this.gainNode) {
      return;
    }

    this.stopSource();
    const source = this.context.createBufferSource();
    source.buffer = this.decoded;
    source.playbackRate.value = this.speed;
    source.connect(this.gainNode);

    source.onended = () => {
      if (this.source !== source || !this.isPlaying || this.isPaused) {
        return;
      }

      this.source = null;
      this.isPlaying = false;
      this.isPaused = false;
      this.offsetTime = this.getTotalTime();
      globalEvent.emit("player_song_stopped", {
        song: this.song,
        interrupted: false,
      });
    };

    this.source = source;
    this.offsetTime = offset;
    this.startedAt = this.context.currentTime;
    source.start(0, offset);
  }

  private stopSource(): void {
    const source = this.source;

    if (!source) {
      return;
    }

    this.source = null;
    source.onended = null;

    try {
      source.stop();
    } catch {
      // Source may already be stopped
    }

    source.disconnect();
  }

  start(): void {
    if (!this.context || !this.decoded || (this.isPlaying && !this.isPaused)) {
      return;
    }

    if (this.isPaused) {
      this.resume();
      return;
    }

    if (this.context.state === "suspended") {
      void this.context.resume().catch(() => {});
    }

    this.isPlaying = true;
    this.isPaused = false;
    this.startSourceAt(this.offsetTime);
  }

  pause(): void {
    if (!this.isPlaying || this.isPaused) {
      return;
    }

    this.offsetTime = this.getCurrentPlaybackTime();
    this.isPaused = true;
    this.stopSource();
  }

  resume(): void {
    if (!this.context || !this.decoded || !this.isPlaying || !this.isPaused) {
      return;
    }

    if (this.context.state === "suspended") {
      void this.context.resume().catch(() => {});
    }

    this.isPaused = false;
    this.startSourceAt(this.offsetTime);
  }

  stop(interrupted = false): void {
    if (!this.isPlaying && !this.isPaused) {
      return;
    }

    this.isPlaying = false;
    this.isPaused = false;
    this.offsetTime = 0;
    this.stopSource();
    globalEvent.emit("player_song_stopped", {
      song: this.song,
      interrupted,
    });
  }

  getSpeed(): number {
    return this.speed;
  }

  setSpeed(speed: number): void {
    if (!Number.isFinite(speed) || speed <= 0) {
      return;
    }

    if (this.isPlaying && !this.isPaused && this.context && this.source) {
      this.offsetTime = this.getCurrentPlaybackTime();
      this.startedAt = this.context.currentTime;
      this.speed = speed;
      this.source.playbackRate.setValueAtTime(
        speed,
        this.context.currentTime,
      );
    } else {
      this.speed = speed;
    }

    globalEvent.emit("player_song_speed_changed", { speed });
  }

  getCurrentPlaybackTime(): number {
    const total = this.getTotalTime();

    if (this.isPlaying && !this.isPaused && this.context) {
      const elapsed = (this.context.currentTime - this.startedAt) * this.speed;

      return Math.max(0, Math.min(total, this.offsetTime + elapsed));
    }

    return Math.max(0, Math.min(total, this.offsetTime));
  }

  getTotalTime(): number {
    return this.decoded?.duration ?? 0;
  }

  seek(timeSeconds: number): void {
    if (!Number.isFinite(timeSeconds)) {
      return;
    }

    const previousTime = this.getCurrentPlaybackTime();
    const total = this.getTotalTime();
    const target = Math.max(0, Math.min(total, timeSeconds));
    this.offsetTime = target;

    if (this.isPlaying && !this.isPaused) {
      this.stopSource();

      if (target >= total) {
        this.isPlaying = false;
        this.isPaused = false;
        globalEvent.emit("player_song_stopped", {
          song: this.song,
          interrupted: false,
        });
      } else {
        this.startSourceAt(target);
      }
    }

    globalEvent.emit("player_song_seeked", {
      previousTime,
      time: target,
    });
  }

  cleanup(): void {
    this.isPlaying = false;
    this.isPaused = false;
    this.muted = false;
    this.offsetTime = 0;
    this.startedAt = 0;
    this.stopSource();
    this.decoded = null;
    this.gainNode?.disconnect();
    this.gainNode = null;

    if (this.context && this.context.state !== "closed") {
      void this.context.close();
    }

    this.context = null;
    this.song = null;
  }

  isRunning(): boolean {
    return this.isPlaying;
  }

  isPausedState(): boolean {
    return this.isPaused;
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;

    if (this.context && this.gainNode) {
      this.gainNode.gain.setTargetAtTime(
        muted ? 0 : this.volume,
        this.context.currentTime,
        0.01,
      );
    }
  }

  setVolume(volumePercent: number): void {
    const clamped = Math.max(0, Math.min(100, volumePercent));
    this.volume = clamped / 100;

    if (this.context && this.gainNode && !this.muted) {
      this.gainNode.gain.setTargetAtTime(
        this.volume,
        this.context.currentTime,
        0.015,
      );
    }
  }
}
