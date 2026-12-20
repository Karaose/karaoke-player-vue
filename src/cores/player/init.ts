import {
  Directory,
  Filesystem,
  Encoding,
} from "@capacitor/filesystem";
import { Song, SongType } from "./obj/song";
import { IKaraokePlayerProcessor } from "./obj/interfaces";
import { Synthetizer } from "spessasynth_lib";
import globalEvent from "../global_events";
import { KaraokePlayerMidiProcessor } from "./processors/midiProcessor";
import { KaraokePlayerAudioProcessor } from "./processors/audioProcessor";
import { Buffer } from "buffer";
import {
  isPlatformPhone,
  isPlatformDesktop,
} from "../utils/util_platform";
import { DirectoryManager } from "../managers/directory_manager";
import { AudioManager } from "../managers/audio_manager";
import { LyricParser } from "./parsers/lyricParser";
import { SettingsManager } from "../managers/settings_manager";

export class Player {
  private static _instance: Player;
  public songs: Song[];
  public queueSongs: Song[];
  public playingSong: Song | null = null;
  private selectedTranslationLang: string | null = null;
  private pendingTranslationResolve:
    | ((lang: string | null) => void)
    | null = null;
  private playRequestId: number = 0;
  private muted: boolean = false;
  private audioContext: AudioContext | null = null;
  private synthGain: GainNode | null = null;
  private synth: Synthetizer | null = null;
  private currentProcessor: IKaraokePlayerProcessor | null =
    null;
  private score: number = 0;
  private lyricFrames: {} = [];
  private totalSongs: number = 0;
  private loadingProgress = {
    songName: "",
    queuedSongs: 0,
    percentage: 0,
    preparingAudio: false,
  };

  private constructor() {
    this.songs = [];
    this.queueSongs = [];
    globalEvent.on("player_song_stopped", () =>
      this.playSongInQueue(),
    );
  }

  public static instance(): Player {
    return (
      this._instance || (this._instance = new Player())
    );
  }

  public async setup(): Promise<void> {
    this.loadingProgress = {
      songName: "",
      queuedSongs: 0,
      percentage: 0,
      preparingAudio: false,
    };
    globalEvent.emit("player_load_start");
    await this.loadAllSongs();

    if (this.songs.length === 0) {
      this.updateLoadingProgress({
        percentage: 100,
        queuedSongs: 0,
        preparingAudio: false,
      });
      globalEvent.emit("player_load_end");
      return;
    }

    if (
      this.songs.some(
        (song) => song.getSongType() === SongType.MIDI,
      )
    ) {
      this.updateLoadingProgress({ preparingAudio: true });
      await this.loadSynth();
    }
    this.updateLoadingProgress({
      percentage: 100,
      queuedSongs: 0,
      preparingAudio: false,
    });
    globalEvent.emit("player_load_end");
    await AudioManager.instance().playWaitingMusic();
  }

  public async loadAllSongs() {
    try {
      const songFolders =
        await DirectoryManager.getSongFolders();
      const songsPath =
        await DirectoryManager.getSongsPath();

      this.totalSongs = songFolders.length;
      let processed = 0;
      let lastPaint = performance.now();
      this.updateLoadingProgress({
        queuedSongs: this.totalSongs,
        percentage: this.totalSongs ? 0 : 90,
      });

      console.log(
        `Total songs to load: ${this.totalSongs}`,
      );

      for (let songFolder of songFolders) {
        this.updateLoadingProgress({
          songName: songFolder.name,
        });
        try {
          const path = isPlatformPhone()
            ? `${songsPath}/${songFolder.name}/config.json`
            : `${songFolder.path}\\config.json`;

          const songFile = isPlatformPhone()
            ? await Filesystem.readFile({
                path,
                directory: Directory.External,
                encoding: Encoding.UTF8,
              })
            : await window.electronAPI.readTextFile(path);

          if (songFile) {
            const songJson = JSON.parse(
              isPlatformPhone()
                ? (songFile.data as string)
                : songFile.content,
            );
            const song = new Song();
            const rawNumber =
              songJson.number === undefined ||
              songJson.number === null
                ? ""
                : String(songJson.number).trim();

            if (rawNumber && !/^\d{1,10}$/.test(rawNumber)) {
              console.warn(
                `Invalid song number "${rawNumber}" in ${songFolder.path ?? songFolder.name} (expected 1-10 digits)`,
              );
              continue;
            }

            song.setNumber(rawNumber);
            song.setParentFolder(
              isPlatformPhone()
                ? `${songsPath}/${songFolder.name}`
                : songFolder.path,
            );
            song.setTitle(songJson.title);
            song.setTitleTranslit(songJson.title_translit);
            song.setArtist(songJson.artist);
            song.setSongPath(songJson?.song_path);
            song.setLyricPath(songJson?.lyric_path);
            const rawTranslation = songJson?.translation;
            if (
              rawTranslation &&
              typeof rawTranslation === "object" &&
              !Array.isArray(rawTranslation)
            ) {
              song.setTranslationPaths(
                rawTranslation as Record<string, string>,
              );
            } else if (typeof rawTranslation === "string") {
              song.setTranslationPaths({
                en: rawTranslation,
              });
            }
            song.setBgPath(songJson?.bg_path);
            song.setJudgementPath(songJson?.judgement_path);
            song.setSongType(
              /\.(mid|kar)$/i.test(
                songJson?.song_path ?? "",
              )
                ? SongType.MIDI
                : SongType.AUDIO,
            );
            this.loadSong(song);
          }
        } catch (error) {
          console.error(
            `Error loading song folder: ${songFolder.path ?? songFolder.name}`,
            error,
          );
        } finally {
          processed++;
          this.updateLoadingProgress({
            queuedSongs: this.totalSongs - processed,
            percentage: Math.round(
              (processed / this.totalSongs) * 90,
            ),
          });
          // Allow the loading screen to paint between small cached file reads.
          if (performance.now() - lastPaint >= 16) {
            await new Promise<void>((resolve) => {
              setTimeout(resolve, 0);
            });
            lastPaint = performance.now();
          }
        }
      }
    } catch (error) {
      console.error("Error loading songs:", error);
    }
  }

  public loadSong(song: Song) {
    this.songs.push(song);

    this.updateLoadingProgress({
      songName: song.getTitle() || "",
    });
  }

  public getLoadingProgress() {
    return { ...this.loadingProgress };
  }

  private updateLoadingProgress(
    update: Partial<typeof this.loadingProgress>,
  ) {
    this.loadingProgress = {
      ...this.loadingProgress,
      ...update,
    };
    globalEvent.emit(
      "player_load_update",
      this.getLoadingProgress(),
    );
  }

  public async loadSynth() {
    try {
      let sfontBuffer = null;
      let soundfontPath: string =
        SettingsManager.instance().getSettingsSoundfontFile() as string;
      if (!soundfontPath) {
        sfontBuffer = await (
          await fetch("SGM.sf3")
        ).arrayBuffer();
      } else {
        sfontBuffer =
          await DirectoryManager.instance().readSoundfont(
            soundfontPath,
          );
        if (!sfontBuffer) {
          sfontBuffer = await (
            await fetch("SGM.sf3")
          ).arrayBuffer();
        }
      }

      this.audioContext = new AudioContext();
      await this.audioContext.audioWorklet.addModule(
        "worklet_processor.min.js",
      );
      this.synthGain = this.audioContext.createGain();
      this.synthGain.gain.value = this.muted ? 0 : 1;
      this.synthGain.connect(this.audioContext.destination);
      this.synth = new Synthetizer(
        this.synthGain as unknown as AudioDestinationNode,
        sfontBuffer,
      );
    } catch (error) {
      console.error("Error loading synthesizer:", error);
    }
  }

  public getLoadedSongs() {
    return this.songs;
  }

  public addSongToQueue(
    song: Song,
    playIfEmpty: boolean = false,
  ) {
    this.queueSongs.push(song);
    globalEvent.emit("song_queue_added", {
      song,
      queueSongs: this.queueSongs,
      length: this.queueSongs.length,
    });
    if (
      playIfEmpty &&
      !this.playingSong &&
      this.queueSongs.length === 1
    )
      this.playSongInQueue();
  }

  private static normalizeSongNumber(value: string): string | null {
    const trimmed = String(value ?? "").trim();

    if (!/^\d{1,10}$/.test(trimmed)) {
      return null;
    }

    const stripped = trimmed.replace(/^0+/, "");

    return stripped || null;
  }

  public getSongByNumber(number: string): Song | undefined {
    const target = Player.normalizeSongNumber(number);

    if (!target) {
      return undefined;
    }

    return this.songs.find((song) => {
      const candidate = Player.normalizeSongNumber(
        song.getNumber(),
      );

      return candidate === target;
    });
  }

  public addSongByNumber(number: string) {
    const song = this.getSongByNumber(number);
    if (song) this.addSongToQueue(song, true);
  }

  public getSelectedTranslationLang(): string | null {
    return this.selectedTranslationLang;
  }

  private resolvePendingTranslation(
    lang: string | null,
  ): void {
    if (this.pendingTranslationResolve) {
      const resolve = this.pendingTranslationResolve;
      this.pendingTranslationResolve = null;
      resolve(lang);
    }
  }

  public async playSong(song: Song) {
    if (!song) {
      return;
    }

    const requestId = ++this.playRequestId;
    this.resolvePendingTranslation(null);

    const translationEntries = Object.entries(
      song.getTranslationPaths() ?? {},
    ).filter(
      ([, filePath]) =>
        typeof filePath === "string" &&
        filePath.trim().length > 0,
    );

    if (translationEntries.length > 1) {
      const chosenLang = await new Promise<string | null>(
        (resolve) => {
          this.pendingTranslationResolve = resolve;
          globalEvent.emit("player_translation_select", {
            song,
            languages: translationEntries.map(
              ([lang]) => lang,
            ),
            resolve: (lang: string | null) => {
              this.resolvePendingTranslation(lang);
            },
          });
        },
      );

      if (requestId !== this.playRequestId) {
        return;
      }

      this.selectedTranslationLang = chosenLang;
    } else if (translationEntries.length === 1) {
      this.selectedTranslationLang =
        translationEntries[0]?.[0] ?? null;
    } else {
      this.selectedTranslationLang = null;
    }

    AudioManager.instance().stopWaitingMusic();
    try {
      this.playingSong = song;
      const songPath: string = `${song.getParentFolder()}/${song.getSongPath()}`;

      const songBuffer = isPlatformPhone()
        ? Buffer.from(
            String(
              (
                await Filesystem.readFile({
                  path: songPath,
                  directory: Directory.External,
                })
              ).data,
            ),
            "base64",
          )
        : (await window.electronAPI.readFile(songPath))
            .buffer;

      this.playingSong.setFileBuffer(songBuffer);
      this.lyricFrames =
        await LyricParser.parseLyricFramesFromSong(
          song,
        ).catch((error) => {
          console.error(
            "Could not load song lyrics:",
            error,
          );
          return { lyricGroups: [], frames: [] };
        });
      this.currentProcessor?.cleanup();
      this.currentProcessor =
        song.getSongType() === SongType.MIDI
          ? new KaraokePlayerMidiProcessor()
          : new KaraokePlayerAudioProcessor();

      await this.currentProcessor?.processSong(song);
      this.currentProcessor?.setMuted(this.muted);
      this.currentProcessor?.start();
      globalEvent.emit("player_song_played", {
        song,
        queueSongs: this.queueSongs,
      });
    } catch (error) {
      console.error("Error playing song:", error);
      this.currentProcessor?.cleanup();
      this.currentProcessor = null;
      this.playingSong = null;
    }
  }

  public async getCurrentVideoBackground() {
    try {
      const song: Song | null = this.playingSong;
      const background = song?.getBgPath();
      if (!song || !background) return null;
      const filePath = `${song.getParentFolder()}/${background}`;
      if (isPlatformPhone()) {
        const { uri } = await Filesystem.getUri({
          path: filePath,
          directory: Directory.External,
        });
        return DirectoryManager.convertFileSrc(uri);
      }
      return DirectoryManager.convertFileSrc(filePath);
    } catch (error) {
      console.error(
        "Error getting current background:",
        error,
      );
      return null;
    }

    return null;
  }

  public async playSongInQueue() {
    if (this.queueSongs.length > 0) {
      const song = this.queueSongs.shift();
      if (song) {
        this.playSong(song);
        globalEvent.emit("song_queue_played", {
          song,
          queueSongs: this.queueSongs,
          length: this.queueSongs.length,
        });
        globalEvent.emit("song_queue_updated", {
          song,
          queueSongs: this.queueSongs,
          length: this.queueSongs.length,
        });
      }
    } else {
      this.currentProcessor?.stop(false);
      this.lyricFrames = [];
      this.playingSong = null;
      await AudioManager.instance().playWaitingMusic();
    }
  }

  public setScore(score: number) {
    this.score = score;
    globalEvent.emit("player_score_updated", { score });
  }

  public getCurrentTime(): number {
    return (
      this.currentProcessor?.getCurrentPlaybackTime() || 0
    );
  }
  public getPlayingSong(): Song | null {
    return this.playingSong;
  }
  public getQueueSongs(): Song[] {
    return this.queueSongs;
  }
  public getDuration() {
    return this.currentProcessor?.getTotalTime() || 0;
  }
  public getProcessor() {
    return this.currentProcessor;
  }

  public isPaused(): boolean {
    return this.currentProcessor?.isPausedState() ?? false;
  }

  public setPaused(paused: boolean): void {
    if (
      !this.playingSong ||
      !this.currentProcessor?.isRunning() ||
      this.isPaused() === paused
    )
      return;
    if (paused) this.currentProcessor.pause();
    else this.currentProcessor.resume();
    globalEvent.emit("player_song_pause_changed", {
      paused: this.isPaused(),
    });
  }

  public togglePause(): void {
    this.setPaused(!this.isPaused());
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setSynthMuted(muted: boolean): void {
    if (this.audioContext && this.synthGain) {
      this.synthGain.gain.setTargetAtTime(
        muted ? 0 : 1,
        this.audioContext.currentTime,
        0.015,
      );
    }
  }

  public setMuted(muted: boolean): void {
    if (!this.playingSong || !this.currentProcessor?.isRunning()) {
      return;
    }

    if (this.muted === muted) {
      return;
    }

    this.muted = muted;
    this.currentProcessor.setMuted(muted);
    globalEvent.emit("player_song_mute_changed", {
      muted: this.muted,
    });
  }

  public toggleMute(): void {
    this.setMuted(!this.muted);
  }

  public getSynth() {
    return this.synth;
  }

  public getLyricFrames() {
    return this.lyricFrames;
  }

  public getScore() {
    return this.score;
  }

  public clearQueue() {
    this.queueSongs = [];
    globalEvent.emit("song_queue_clear");
  }

  public nextSong(interrupted: boolean = false) {
    this.currentProcessor?.stop(interrupted);
    this.lyricFrames = [];
    if (!interrupted) {
      this.playSongInQueue();
    }
  }

  public cleanup() {
    this.playRequestId++;
    this.resolvePendingTranslation(null);
    this.selectedTranslationLang = null;
    this.muted = false;
    this.setSynthMuted(false);
    this.playingSong = null;
    this.currentProcessor?.cleanup();
    this.currentProcessor = null;
    this.queueSongs = [];
    this.songs = [];
    this.lyricFrames = [];
    this.synthGain?.disconnect();
    this.synthGain = null;
    this.synth = null;
    this.totalSongs = 0;
    this.audioContext = null;
    this.loadingProgress = {
      songName: "",
      queuedSongs: 0,
      percentage: 0,
      preparingAudio: false,
    };
  }

  public async getBackgroundsItems(): Promise<string[]> {
    const url =
      await DirectoryManager.instance().getAssetURL(
        "bg",
        SettingsManager.instance().getProjectAsset("bg"),
      );
    return url ? [url] : [];
  }

  public async getSongsItems() {
    return isPlatformPhone()
      ? Filesystem.readdir({
          path: await DirectoryManager.getSongsPath(),
          directory: Directory.External,
        })
      : [];
  }
}
