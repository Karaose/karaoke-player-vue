import { Store } from "src/cores/store";
import {
  normalizeCountdownMode,
  type CountdownMode,
} from "../player/countdown";
import { restorePianoInstrument } from "../player/pianoInstruments";

export type DirectoryKind =
  | "songs"
  | "bg"
  | "title"
  | "waiting"
  | "soundfonts";
export type DirectoryPaths = Record<DirectoryKind, string>;
export type JudgementVisual = "visual1" | "visual2" | "visual3";

export class SettingsManager {
  private static _instance: SettingsManager;

  public static instance(): SettingsManager {
    if (!SettingsManager._instance) {
      SettingsManager._instance = new SettingsManager();
    }
    return SettingsManager._instance;
  }

  private setSetting(
    key: string,
    value: string | number | boolean | null,
  ) {
    if (value === null) {
      Store.removeStore(key);
      return;
    }

    Store.setStore(key, value);
  }

  private getSetting(
    key: string,
  ): string | number | boolean | null {
    return Store.getStore(key);
  }

  public getSettingsHomeMusic(): boolean {
    return (
      (this.getSetting(
        "settings.general.homeMusic",
      ) as boolean) || false
    );
  }

  public setSettingsHomeMusic(value: boolean) {
    this.setSetting("settings.general.homeMusic", value);
  }

  public getJudgementVisual(): JudgementVisual {
    const value = this.getSetting(
      "settings.general.judgementVisual",
    );

    if (value === "visual2" || value === "visual3") {
      return value;
    }

    return "visual1";
  }

  public setJudgementVisual(value: JudgementVisual) {
    const normalized: JudgementVisual =
      value === "visual2" || value === "visual3"
        ? value
        : "visual1";

    this.setSetting(
      "settings.general.judgementVisual",
      normalized,
    );
  }

  public getHideEmptyQueue(): boolean {
    const value = this.getSetting(
      "settings.general.hideEmptyQueue",
    );

    return typeof value === "boolean" ? value : true;
  }

  public setHideEmptyQueue(value: boolean) {
    this.setSetting(
      "settings.general.hideEmptyQueue",
      Boolean(value),
    );
  }

  public getShowFps(): boolean {
    const value = this.getSetting(
      "settings.general.showFps",
    );

    return typeof value === "boolean" ? value : true;
  }

  public setShowFps(value: boolean) {
    this.setSetting(
      "settings.general.showFps",
      Boolean(value),
    );
  }

  public getSongTitleDelay(): number {
    const raw = this.getSetting(
      "settings.general.songTitleDelay",
    );

    if (raw === null || raw === undefined) {
      return 2;
    }

    const num = Number(raw);

    if (!Number.isFinite(num)) {
      return 2;
    }

    return Math.max(0, Math.min(15, Math.round(num)));
  }

  public setSongTitleDelay(value: number) {
    const num = Number(value);
    const clamped = Number.isFinite(num)
      ? Math.max(0, Math.min(15, Math.round(num)))
      : 2;

    this.setSetting(
      "settings.general.songTitleDelay",
      clamped,
    );
  }

  public setSettingsHomeMusicVolume(value: number) {
    this.setSetting(
      "settings.general.homeMusicVolume",
      value || 1,
    );
  }

  public getSettingsHomeMusicVolume(): number {
    return (
      (this.getSetting(
        "settings.general.homeMusicVolume",
      ) as number) || 1
    );
  }

  public getSettingsWaitingMusic(): boolean {
    return (
      (this.getSetting(
        "settings.general.waitingMusic",
      ) as boolean) || false
    );
  }

  public setSettingsWaitingMusic(value: boolean) {
    this.setSetting("settings.general.waitingMusic", value);
  }

  public setSettingsWaitingMusicVolume(value: number) {
    this.setSetting(
      "settings.general.waitingMusicVolume",
      value || 1,
    );
  }

  public getSettingsWaitingMusicVolume(): number {
    return (
      (this.getSetting(
        "settings.general.waitingMusicVolume",
      ) as number) || 1
    );
  }

  public setSettingsSoundfontFile(value: string | null) {
    this.setSetting("settings.sounds.soundfontPath", value);
  }

  public getSettingsSoundfontFile(): string | null {
    return (
      (this.getSetting("settings.sounds.soundfontPath") as
        | string
        | null) || null
    );
  }

  public getSongVolume(): number {
    const raw = this.getSetting(
      "settings.sounds.songVolume",
    );

    if (raw === null || raw === undefined) {
      return 100;
    }

    const num = Number(raw);

    if (!Number.isFinite(num)) {
      return 100;
    }

    return Math.max(0, Math.min(100, Math.round(num)));
  }

  public setSongVolume(value: number) {
    const num = Number(value);
    const clamped = Number.isFinite(num)
      ? Math.max(0, Math.min(100, Math.round(num)))
      : 100;

    this.setSetting(
      "settings.sounds.songVolume",
      clamped,
    );
  }

  public getPianoCueVolume(): number {
    const raw = this.getSetting(
      "settings.sounds.pianoCueVolume",
    );

    if (raw === null || raw === undefined) {
      return 200;
    }

    const num = Number(raw);

    if (!Number.isFinite(num)) {
      return 200;
    }

    return Math.max(0, Math.min(1000, Math.round(num)));
  }

  public setPianoCueVolume(value: number) {
    const num = Number(value);
    const clamped = Number.isFinite(num)
      ? Math.max(0, Math.min(1000, Math.round(num)))
      : 200;

    this.setSetting(
      "settings.sounds.pianoCueVolume",
      clamped,
    );
  }

  public getPianoCueInstrument(): string {
    return restorePianoInstrument(
      this.getSetting("settings.sounds.pianoCueInstrument"),
    );
  }

  public setPianoCueInstrument(value: string) {
    this.setSetting(
      "settings.sounds.pianoCueInstrument",
      restorePianoInstrument(value),
    );
  }

  public getLyricOutlineColor(): string {
    return (
      (this.getSetting(
        "settings.lyrics.outlineColor",
      ) as string) || "#ffffff"
    );
  }

  public getLyricCountdownMode(): CountdownMode {
    return normalizeCountdownMode(
      this.getSetting("settings.lyrics.countdownMode"),
    );
  }

  public setLyricCountdownMode(value: CountdownMode) {
    this.setSetting(
      "settings.lyrics.countdownMode",
      normalizeCountdownMode(value),
    );
  }

  public getProjectAsset(
    kind: "bg" | "title" | "waiting",
  ): string | null {
    return this.getSetting(
      "settings.directories." + kind,
    ) as string | null;
  }

  public setProjectAsset(
    kind: "bg" | "title" | "waiting",
    value: string | null,
  ) {
    this.setSetting(
      "settings.directories." + kind,
      value || null,
    );
  }

  public getSongsPath(): string {
    return (
      (this.getSetting(
        "settings.directories.songsPath",
      ) as string) || ""
    );
  }

  public setSongsPath(value: string) {
    this.setSetting(
      "settings.directories.songsPath",
      value.trim() || null,
    );
  }

  public getSongsHostApiUrl(): string {
    return (
      (this.getSetting(
        "settings.directories.songsHostApiUrl",
      ) as string) || ""
    );
  }

  public setSongsHostApiUrl(value: string) {
    this.setSetting(
      "settings.directories.songsHostApiUrl",
      value.trim() || null,
    );
  }

  public getSongsHostIgnoreSsl(): boolean {
    return (
      (this.getSetting(
        "settings.directories.songsHostIgnoreSsl",
      ) as boolean) || false
    );
  }

  public setSongsHostIgnoreSsl(value: boolean) {
    this.setSetting(
      "settings.directories.songsHostIgnoreSsl",
      Boolean(value),
    );
  }

  public getDirectoryPaths(): DirectoryPaths {
    return {
      songs: this.getSongsPath(),
      bg:
        (this.getSetting(
          "settings.directories.backgroundsPath",
        ) as string) || "",
      title:
        (this.getSetting(
          "settings.directories.homeMusicPath",
        ) as string) || "",
      waiting:
        (this.getSetting(
          "settings.directories.waitingMusicPath",
        ) as string) || "",
      soundfonts:
        (this.getSetting(
          "settings.directories.soundfontsPath",
        ) as string) || "",
    };
  }

  public setDirectoryPaths(paths: DirectoryPaths) {
    this.setSongsPath(paths.songs);
    this.setSetting(
      "settings.directories.backgroundsPath",
      paths.bg.trim() || null,
    );
    this.setSetting(
      "settings.directories.homeMusicPath",
      paths.title.trim() || null,
    );
    this.setSetting(
      "settings.directories.waitingMusicPath",
      paths.waiting.trim() || null,
    );
    this.setSetting(
      "settings.directories.soundfontsPath",
      paths.soundfonts.trim() || null,
    );
  }

  public getOnlineSearchSettings(): {
    provider: "youtube" | "json";
    apiKey: string;
    endpoint: string;
    backendUrl: string;
    ignoreSsl: boolean;
    karaokeOnly: boolean;
  } {
    const rawKaraokeOnly = this.getSetting(
      "settings.online.karaokeOnly",
    );

    return {
      provider:
        this.getSetting("settings.online.provider") ===
        "json"
          ? "json"
          : "youtube",
      apiKey:
        (this.getSetting(
          "settings.online.apiKey",
        ) as string) || "",
      endpoint:
        (this.getSetting(
          "settings.online.endpoint",
        ) as string) || "",
      backendUrl:
        (this.getSetting(
          "settings.online.backendUrl",
        ) as string) || "",
      ignoreSsl:
        (this.getSetting(
          "settings.online.ignoreSsl",
        ) as boolean) || false,
      karaokeOnly:
        typeof rawKaraokeOnly === "boolean"
          ? rawKaraokeOnly
          : true,
    };
  }

  public setOnlineSearchSettings(value: {
    provider: "youtube" | "json";
    apiKey: string;
    endpoint: string;
    backendUrl?: string;
    ignoreSsl?: boolean;
    karaokeOnly?: boolean;
  }) {
    this.setSetting(
      "settings.online.provider",
      value.provider,
    );
    this.setSetting(
      "settings.online.apiKey",
      value.apiKey.trim() || null,
    );
    this.setSetting(
      "settings.online.endpoint",
      value.endpoint.trim() || null,
    );
    if (value.backendUrl !== undefined) {
      this.setSetting(
        "settings.online.backendUrl",
        value.backendUrl.trim() || null,
      );
    }
    this.setSetting(
      "settings.online.ignoreSsl",
      Boolean(value.ignoreSsl),
    );
    this.setSetting(
      "settings.online.karaokeOnly",
      value.karaokeOnly !== false,
    );
  }

  public getWebSocketSettings(): {
    enabled: boolean;
    host: string;
    port: number;
  } {
    const rawPort = Number(
      this.getSetting("settings.websocket.port"),
    );
    const port =
      Number.isFinite(rawPort) &&
      rawPort >= 1 &&
      rawPort <= 65535
        ? Math.round(rawPort)
        : 8765;

    return {
      enabled:
        (this.getSetting(
          "settings.websocket.enabled",
        ) as boolean) || false,
      host:
        (
          (this.getSetting(
            "settings.websocket.host",
          ) as string) || "127.0.0.1"
        ).trim() || "127.0.0.1",
      port,
    };
  }

  public setWebSocketSettings(value: {
    enabled: boolean;
    host: string;
    port: number;
  }) {
    const rawPort = Number(value.port);
    const port =
      Number.isFinite(rawPort) &&
      rawPort >= 1 &&
      rawPort <= 65535
        ? Math.round(rawPort)
        : 8765;

    this.setSetting(
      "settings.websocket.enabled",
      Boolean(value.enabled),
    );
    this.setSetting(
      "settings.websocket.host",
      value.host.trim() || "127.0.0.1",
    );
    this.setSetting("settings.websocket.port", port);
  }

  public setLyricOutlineColor(value: string) {
    this.setSetting("settings.lyrics.outlineColor", value);
  }

  public getLyricFilledColor(): string {
    return (
      (this.getSetting(
        "settings.lyrics.filledColor",
      ) as string) || "#FF0000"
    );
  }

  public setLyricFilledColor(value: string) {
    this.setSetting("settings.lyrics.filledColor", value);
  }

  public getTranslationBackground(): boolean {
    const value = this.getSetting(
      "settings.lyrics.translationBackground",
    );

    if (value === null || value === undefined) {
      return true;
    }

    return Boolean(value);
  }

  public setTranslationBackground(value: boolean) {
    this.setSetting(
      "settings.lyrics.translationBackground",
      Boolean(value),
    );
  }
}
