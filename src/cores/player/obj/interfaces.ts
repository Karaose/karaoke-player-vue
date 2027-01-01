import { Song } from "./song";

export interface IKaraokePlayerProcessor {
  processSong(song: Song): Promise<Song>;
  start(): void;
  pause(): void;
  resume(): void;
  stop(interrupted: boolean): void;
  getSpeed(): number;
  setSpeed(speed: number): void;
  getCurrentPlaybackTime(): number;
  getTotalTime(): number;
  seek(timeSeconds: number): void;
  cleanup(): void;
  isRunning(): boolean;
  isPausedState(): boolean;
  isMuted(): boolean;
  setMuted(muted: boolean): void;
  setVolume?(volumePercent: number): void;
}
