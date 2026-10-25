import { Store } from "src/cores/store";
import { normalizeCountdownMode, type CountdownMode } from "../player/countdown";

export class SettingsManager {
  private static _instance: SettingsManager;

  public static instance(): SettingsManager {
    if (!SettingsManager._instance) {
      SettingsManager._instance = new SettingsManager();
    }
    return SettingsManager._instance;
  }

  private setSetting(key: string, value: string | number | boolean | null) {
    if (value === null) {
      Store.removeStore(key);
      return;
    }

    Store.setStore(key, value);
  }

  private getSetting(key: string): string | number | boolean | null {
    return Store.getStore(key);
  }

  public getSettingsHomeMusic(): boolean {
    return (this.getSetting("settings.general.homeMusic") as boolean) || false;
  }

  public setSettingsHomeMusic(value: boolean) {
    this.setSetting("settings.general.homeMusic", value);
  }

  public setSettingsHomeMusicVolume(value: number) {
    this.setSetting("settings.general.homeMusicVolume", value || 1);
  }

  public getSettingsHomeMusicVolume(): number {
    return (this.getSetting("settings.general.homeMusicVolume") as number) || 1;
  }

  public getSettingsWaitingMusic(): boolean {
    return (this.getSetting("settings.general.waitingMusic") as boolean) || false;
  }

  public setSettingsWaitingMusic(value: boolean) {
    this.setSetting("settings.general.waitingMusic", value);
  }

  public setSettingsWaitingMusicVolume(value: number) {
    this.setSetting("settings.general.waitingMusicVolume", value || 1);
  }

  public getSettingsWaitingMusicVolume(): number {
    return (this.getSetting("settings.general.waitingMusicVolume") as number) || 1;
  }

  public setSettingsSoundfontFile(value: string | null) {
    this.setSetting("settings.sounds.soundfontPath", value);
  }

  public getSettingsSoundfontFile(): string | null {
    return (this.getSetting("settings.sounds.soundfontPath") as string | null) || null;
  }

  public getLyricOutlineColor(): string {
    return (this.getSetting("settings.lyrics.outlineColor") as string) || "#ffffff";
  }

  public getLyricCountdownMode(): CountdownMode {
    return normalizeCountdownMode(this.getSetting("settings.lyrics.countdownMode"));
  }

  public setLyricCountdownMode(value: CountdownMode) {
    this.setSetting("settings.lyrics.countdownMode", normalizeCountdownMode(value));
  }

  public getProjectAsset(kind: "bg" | "title" | "waiting"): string | null {
    return this.getSetting("settings.directories." + kind) as string | null;
  }

  public setProjectAsset(kind: "bg" | "title" | "waiting", value: string | null) {
    this.setSetting("settings.directories." + kind, value || null);
  }

  public getSongsPath(): string {
    return (this.getSetting("settings.directories.songsPath") as string) || "";
  }

  public setSongsPath(value: string) {
    this.setSetting("settings.directories.songsPath", value.trim() || null);
  }

  public getOnlineSearchSettings(): { provider: "youtube" | "json"; apiKey: string; endpoint: string } {
    return {
      provider: this.getSetting("settings.online.provider") === "json" ? "json" : "youtube",
      apiKey: (this.getSetting("settings.online.apiKey") as string) || "",
      endpoint: (this.getSetting("settings.online.endpoint") as string) || "",
    };
  }

  public setOnlineSearchSettings(value: { provider: "youtube" | "json"; apiKey: string; endpoint: string }) {
    this.setSetting("settings.online.provider", value.provider);
    this.setSetting("settings.online.apiKey", value.apiKey.trim() || null);
    this.setSetting("settings.online.endpoint", value.endpoint.trim() || null);
  }

  public setLyricOutlineColor(value: string) {
    this.setSetting("settings.lyrics.outlineColor", value);
  }

  public getLyricFilledColor(): string {
    return (this.getSetting("settings.lyrics.filledColor") as string) || "#FF0000";
  }

  public setLyricFilledColor(value: string) {
    this.setSetting("settings.lyrics.filledColor", value);
  }
}
