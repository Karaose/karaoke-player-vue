import type { IKaraokePlayerProcessor } from "../obj/interfaces";
import type { Song } from "../obj/song";
import { Howl } from "howler";
import globalEvent from "src/cores/global_events";

export class KaraokePlayerAudioProcessor implements IKaraokePlayerProcessor {
  private song: Song | null = null;
  private howl: Howl | null = null;
  private objectURL: string | null = null;
  private rejectLoad: ((error: Error) => void) | null = null;
  private isPlaying = false;
  private isPaused = false;
  private muted = false;
  private speed = 1;

  async processSong(song: Song): Promise<Song> {
    this.cleanup();
    const buffer = song.getFileBuffer();
    if (!buffer || buffer.byteLength === 0) throw new Error("Song audio is empty or missing");
    this.song = song;
    this.speed = 1;
    const format = song.getSongPath().split('.').pop()?.toLowerCase() || 'mp3';
    const mimeTypes: Record<string, string> = { mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', m4a: 'audio/mp4', aac: 'audio/aac', flac: 'audio/flac', webm: 'audio/webm' };
    // Copy only the file bytes, including when Electron supplies a Uint8Array.
    const blob = new Blob([new Uint8Array(buffer)], { type: mimeTypes[format] ?? 'audio/mpeg' });
    this.objectURL = URL.createObjectURL(blob);
    try {
      await new Promise<void>((resolve, reject) => {
        this.rejectLoad = reject;
        this.howl = new Howl({
          src: [this.objectURL!],
          format: [format],
          html5: true,
          preload: false,
          onload: () => { this.rejectLoad = null; resolve(); },
          onloaderror: (_id, error) => {
            this.rejectLoad = null;
            reject(new Error('Could not load song audio: ' + error));
          },
          onplayerror: (_id, error) => {
            console.error('Could not play song audio:', error);
            this.stop(true);
          },
          onend: () => this.stop(false),
          onplay: () => {
            this.isPlaying = true;
            this.isPaused = false;
            this.howl?.mute(this.muted);
          },
        });
        this.howl.load();
      });
      return song;
    } catch (error) {
      this.cleanup();
      throw error;
    }
  }

  start(): void {
    if (!this.howl || (this.isPlaying && !this.isPaused)) return;
    if (this.isPaused) { this.resume(); return; }
    this.isPlaying = true;
    this.howl.play();
  }

  pause(): void {
    if (!this.howl || !this.isPlaying || this.isPaused) return;
    this.isPaused = true;
    this.howl.pause();
  }

  resume(): void {
    if (!this.howl || !this.isPlaying || !this.isPaused) return;
    this.isPaused = false;
    this.howl.play();
  }

  stop(interrupted = false): void {
    if (!this.howl || !this.isPlaying) return;
    this.isPlaying = false;
    this.isPaused = false;
    this.howl.stop();
    globalEvent.emit("player_song_stopped", { song: this.song, interrupted });
  }

  getSpeed(): number { return this.speed; }

  setSpeed(speed: number): void {
    if (!this.howl || !Number.isFinite(speed) || speed <= 0) return;
    this.speed = speed;
    this.howl.rate(speed);
    globalEvent.emit("player_song_speed_changed", { speed });
  }

  getCurrentPlaybackTime(): number {
    const position = this.howl?.seek();
    return typeof position === 'number' ? position : 0;
  }

  getTotalTime(): number { return this.howl?.duration() ?? 0; }

  seek(timeSeconds: number): void {
    if (!this.howl || !Number.isFinite(timeSeconds)) {
      return;
    }

    const previousTime = this.getCurrentPlaybackTime();
    const total = this.getTotalTime();
    const target = Math.max(0, Math.min(total, timeSeconds));
    this.howl.seek(target);
    globalEvent.emit("player_song_seeked", {
      previousTime,
      time: target,
    });
  }

  cleanup(): void {
    const reject = this.rejectLoad;
    this.rejectLoad = null;
    reject?.(new Error('Audio loading cancelled'));
    // Unloading a replaced song must not emit an end event and advance the queue.
    this.isPlaying = false;
    this.isPaused = false;
    this.muted = false;
    this.howl?.unload();
    this.howl = null;

    if (this.objectURL) {
      URL.revokeObjectURL(this.objectURL);
      this.objectURL = null;
    }
    this.song = null;
  }

  isRunning(): boolean { return this.isPlaying; }
  isPausedState(): boolean { return this.isPaused; }
  isMuted(): boolean { return this.muted; }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.howl?.mute(muted);
  }
}
