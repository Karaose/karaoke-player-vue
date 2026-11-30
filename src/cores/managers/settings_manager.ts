import { Store } from "src/cores/store";
import {
  normalizeCountdownMode,
  type CountdownMode,
} from "../player/countdown";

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
    ignoreSsl: boolean;
  } {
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
      ignoreSsl:
        (this.getSetting(
          "settings.online.ignoreSsl",
        ) as boolean) || false,
    };
  }

  public setOnlineSearchSettings(value: {
    provider: "youtube" | "json";
    apiKey: string;
    endpoint: string;
    ignoreSsl?: boolean;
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
    this.setSetting(
      "settings.online.ignoreSsl",
      Boolean(value.ignoreSsl),
    );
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
}
