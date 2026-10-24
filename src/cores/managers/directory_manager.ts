import { Directory } from "@capacitor/filesystem";
import { Capacitor } from "@capacitor/core";
import { Filesystem } from "@capacitor/filesystem";
import { SettingsManager } from "./settings_manager";
import { isPlatformDesktop, isPlatformPhone } from "src/cores/utils/util_platform";

export class DirectoryManager {
  private static _instance: DirectoryManager;

  static instance(): DirectoryManager {
    if (!DirectoryManager._instance) {
      DirectoryManager._instance = new DirectoryManager();
    }
    return DirectoryManager._instance;
  }

  private async getCorrectPath(path: string): Promise<string> {
    if (isPlatformPhone()) {
      return path;
    } else if (isPlatformDesktop()) {
      const parentFolder = await window.electronAPI.getAppPath();
      return path ? `${parentFolder}\\${path}` : parentFolder;
    }
    return path;
  }

  public async readFile(path: string, fullDirectory: boolean = false) {
    try {
      const finalPath = fullDirectory ? path : await this.getCorrectPath(path);
      return await window.electronAPI.readFile(finalPath);
    } catch (error) {
      console.error("Error reading file:", error);
      return null;
    }
  }

  public async convertToURL(path: string): Promise<string> {
    const uriResult = await window.electronAPI.getFileURL(path);
    return uriResult.url;
  }

  public async getSoundfontFiles() {
    const soundfontFiles = await window.electronAPI.openDirectory(
      await this.getCorrectPath("soundfonts"),
    );

    return soundfontFiles;
  }

  public async getTitleFile() {
    let destinationPath: string = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3";

    try {
      const title = await window.electronAPI.readFile(await this.getCorrectPath("se\\title.mp3"));

      console.log(this.getCorrectPath("se\\title.mp3"));
      if (title) {
        const uriResult = await window.electronAPI.getFileURL(title.path);
        destinationPath = uriResult.url;
      }
    } catch (error) {
      console.error("Error getting title file:", error);
    }

    return destinationPath;
  }

  public async getWaitingMusicFile() {
    let destinationPath: string = "";

    try {
      const waitingMusic = await window.electronAPI.readFile(
        await this.getCorrectPath("se\\waiting.mp3"),
      );
      if (waitingMusic) {
        const uriResult = await window.electronAPI.getFileURL(waitingMusic.path);
        destinationPath = uriResult.url;
      }
    } catch (error) {
      console.error("Error getting waiting music file:", error);
    }

    return destinationPath;
  }

  public static async getSongsPath(
    path = SettingsManager.instance().getSongsPath(),
  ): Promise<string> {
    const configured = path.trim();
    let folder = configured || "songs";
    if (isPlatformDesktop() && !/^(?:[a-z]:[\\/]|[\\/])/i.test(folder)) {
      const parentFolder = await window.electronAPI.getAppPath();
      folder = `${parentFolder}/${folder}`;
    }
    // Accept a songs directory or a content root containing one.
    if (configured && isPlatformDesktop()) {
      const entries = await window.electronAPI.openDirectory(folder);
      const songs = entries.find((entry: { name: string; isDirectory: boolean }) =>
        entry.isDirectory && entry.name.toLowerCase() === "songs",
      );
      if (songs) return songs.path;
    } else if (configured && isPlatformPhone()) {
      const entries = await Filesystem.readdir({ path: folder, directory: Directory.External });
      const songs = entries.files.find(entry => entry.type === "directory" && entry.name === "songs");
      if (songs) return `${folder.replace(/[\\/]+$/, "")}/${songs.name}`;
    }
    return folder;
  }

  public static async getSongFolders(): Promise<any> {
    let songFolders = [];
    const path = await DirectoryManager.getSongsPath();

    if (isPlatformPhone()) {
      const result = await Filesystem.readdir({
        path,
        directory: Directory.External,
      });
      songFolders = result.files.filter((file) => file.type === "directory");
    } else if (isPlatformDesktop()) {
      const entries = await window.electronAPI.openDirectory(path);
      songFolders = entries.filter((entry: { isDirectory: boolean }) => entry.isDirectory);
    }
    return songFolders;
  }

  public async createMissingFolders() {
    if (isPlatformPhone()) {
      await Filesystem.requestPermissions().catch(() => {});
      await Promise.all(
        ["backgrounds", "songs", "se", "soundfonts"].map((path) =>
          Filesystem.mkdir({
            path,
            directory: Directory.External,
            recursive: true,
          }).catch(console.error),
        ),
      );
    } else if (isPlatformDesktop()) {
      const parentFolder = await window.electronAPI.getAppPath();
      await Promise.all(
        ["backgrounds", "songs", "se", "soundfonts"].map((path) =>
          window.electronAPI.createFolder(parentFolder + "/" + path),
        ),
      );
    }
  }

  public static async convertFileSrc(src: string): Promise<string> {
    if (isPlatformPhone()) {
      return Capacitor.convertFileSrc(src);
    } else if (isPlatformDesktop()) {
      const uriResult = await window.electronAPI.getFileURL(src);
      return uriResult.url;
    }
    return src;
  }
}
