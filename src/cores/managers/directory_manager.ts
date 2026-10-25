import { Directory } from "@capacitor/filesystem";
import { Capacitor } from "@capacitor/core";
import { Filesystem } from "@capacitor/filesystem";
import { SettingsManager } from "./settings_manager";
import {
  isPlatformDesktop,
  isPlatformPhone,
} from "src/cores/utils/util_platform";

export interface ProjectAsset {
  name: string;
  path: string;
}
export type ProjectAssetFolder = "bg" | "se" | "soundfonts";

export class DirectoryManager {
  private assets: Record<
    ProjectAssetFolder,
    ProjectAsset[]
  > = { bg: [], se: [], soundfonts: [] };
  private assetsPath: string | null = null;
  private assetsLoading: Promise<void> | null = null;

  private async listFiles(
    path: string,
  ): Promise<ProjectAsset[]> {
    if (isPlatformDesktop()) {
      const entries =
        await window.electronAPI.openDirectory(path);
      return entries.filter(
        (entry: { isDirectory: boolean }) =>
          !entry.isDirectory,
      );
    }
    if (isPlatformPhone()) {
      const result = await Filesystem.readdir({
        path,
        directory: Directory.External,
      });
      return result.files
        .filter((file) => file.type === "file")
        .map((file) => ({
          name: file.name,
          path: path + "/" + file.name,
        }));
    }
    return [];
  }

  public async loadProjectAssets(
    force = false,
  ): Promise<void> {
    const configured =
      SettingsManager.instance().getSongsPath();
    if (!force && this.assetsPath === configured) {
      return this.assetsLoading ?? Promise.resolve();
    }

    this.assetsPath = configured;
    this.assetsLoading = (async () => {
      const songs = (
        await DirectoryManager.getSongsPath()
      ).replace(/[\\/]+$/, "");
      const root = /(?:^|[\\/])songs$/i.test(songs)
        ? songs.replace(/(?:^|[\\/])songs$/i, "")
        : songs;
      const base = root ? root + "/" : "";

      const extensions = {
        bg: /\.(mp4|webm|m4v|mov|ogv)$/i,
        se: /\.(mp3|wav|ogg|m4a|aac|flac)$/i,
        soundfonts: /\.sf[23]$/i,
      };
      const loaded = {
        bg: [],
        se: [],
        soundfonts: [],
      } as Record<ProjectAssetFolder, ProjectAsset[]>;

      await Promise.all(
        (["bg", "se", "soundfonts"] as const).map(
          async (folder) => {
            let files = (
              await this.listFiles(base + folder).catch(
                () => [],
              )
            ).filter((file) =>
              extensions[folder].test(file.name),
            );
            if (folder === "bg" && !files.length) {
              files = (
                await this.listFiles(
                  base + "backgrounds",
                ).catch(() => [])
              ).filter((file) =>
                extensions.bg.test(file.name),
              );
            }
            loaded[folder] = files.sort((a, b) =>
              a.name.localeCompare(b.name),
            );
          },
        ),
      );
      this.assets = loaded;
    })();
    try {
      await this.assetsLoading;
    } catch (error) {
      this.assetsPath = null;
      throw error;
    }
  }

  public async getProjectAssets() {
    await this.loadProjectAssets();
    return this.assets;
  }

  public async getAssetURL(
    folder: ProjectAssetFolder,
    selected: string | null,
    fallbackName?: string,
  ): Promise<string | null> {
    const files = (await this.getProjectAssets())[folder];
    const file =
      files.find((file) => file.name === selected) ??
      (fallbackName
        ? files.find(
            (file) =>
              file.name
                .toLowerCase()
                .replace(/\.[^.]+$/, "") === fallbackName,
          )
        : files[0]);
    if (!file) return null;
    if (isPlatformPhone()) {
      const { uri } = await Filesystem.getUri({
        path: file.path,
        directory: Directory.External,
      });
      return Capacitor.convertFileSrc(uri);
    }
    return DirectoryManager.convertFileSrc(file.path);
  }

  public async readSoundfont(
    name: string,
  ): Promise<ArrayBuffer | null> {
    const file = (await this.getSoundfontFiles()).find(
      (file) => file.name === name,
    );
    if (!file) return null;
    if (isPlatformPhone()) {
      const result = await Filesystem.readFile({
        path: file.path,
        directory: Directory.External,
      });
      if (typeof result.data !== "string")
        return result.data.arrayBuffer();
      const bytes = Uint8Array.from(
        atob(result.data),
        (char) => char.charCodeAt(0),
      );
      return bytes.buffer;
    }
    return (
      (await this.readFile(file.path, true))?.buffer ?? null
    );
  }

  private static _instance: DirectoryManager;

  static instance(): DirectoryManager {
    if (!DirectoryManager._instance) {
      DirectoryManager._instance = new DirectoryManager();
    }
    return DirectoryManager._instance;
  }

  private async getCorrectPath(
    path: string,
  ): Promise<string> {
    if (isPlatformPhone()) {
      return path;
    } else if (isPlatformDesktop()) {
      const parentFolder =
        await window.electronAPI.getAppPath();
      return path
        ? `${parentFolder}\\${path}`
        : parentFolder;
    }
    return path;
  }

  public async readFile(
    path: string,
    fullDirectory: boolean = false,
  ) {
    try {
      const finalPath = fullDirectory
        ? path
        : await this.getCorrectPath(path);
      return await window.electronAPI.readFile(finalPath);
    } catch (error) {
      console.error("Error reading file:", error);
      return null;
    }
  }

  public async convertToURL(path: string): Promise<string> {
    const uriResult =
      await window.electronAPI.getFileURL(path);
    return uriResult.url;
  }

  public async getSoundfontFiles() {
    return (await this.getProjectAssets()).soundfonts;
  }

  public async getTitleFile() {
    return (
      (await this.getAssetURL(
        "se",
        SettingsManager.instance().getProjectAsset("title"),
        "title",
      )) ?? ""
    );
  }

  public async getWaitingMusicFile() {
    return (
      (await this.getAssetURL(
        "se",
        SettingsManager.instance().getProjectAsset(
          "waiting",
        ),
        "waiting",
      )) ?? ""
    );
  }

  public static async getSongsPath(
    path = SettingsManager.instance().getSongsPath(),
  ): Promise<string> {
    const configured = path.trim();
    let folder = configured || "songs";

    if (
      isPlatformDesktop() &&
      !/^(?:[a-z]:[\\/]|[\\/])/i.test(folder)
    ) {
      const parentFolder =
        await window.electronAPI.getAppPath();
      folder = `${parentFolder}/${folder}`;
    }

    // Accept a songs directory or a content root containing one.
    if (configured && isPlatformDesktop()) {
      const entries =
        await window.electronAPI.openDirectory(folder);
      const songs = entries.find(
        (entry: { name: string; isDirectory: boolean }) =>
          entry.isDirectory &&
          entry.name.toLowerCase() === "songs",
      );
      if (songs) return songs.path;
    } else if (configured && isPlatformPhone()) {
      const entries = await Filesystem.readdir({
        path: folder,
        directory: Directory.External,
      });
      const songs = entries.files.find(
        (entry) =>
          entry.type === "directory" &&
          entry.name === "songs",
      );
      if (songs)
        return `${folder.replace(/[\\/]+$/, "")}/${songs.name}`;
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
      songFolders = result.files.filter(
        (file) =>
          file.type === "directory" &&
          ![
            "bg",
            "backgrounds",
            "se",
            "soundfonts",
          ].includes(file.name.toLowerCase()),
      );
    } else if (isPlatformDesktop()) {
      const entries =
        await window.electronAPI.openDirectory(path);
      songFolders = entries.filter(
        (entry: { name: string; isDirectory: boolean }) =>
          entry.isDirectory &&
          ![
            "bg",
            "backgrounds",
            "se",
            "soundfonts",
          ].includes(entry.name.toLowerCase()),
      );
    }
    return songFolders;
  }

  public async createMissingFolders() {
    if (isPlatformPhone()) {
      await Filesystem.requestPermissions().catch(() => {});
      await Promise.all(
        [
          "bg",
          "backgrounds",
          "songs",
          "se",
          "soundfonts",
        ].map((path) =>
          Filesystem.mkdir({
            path,
            directory: Directory.External,
            recursive: true,
          }).catch(console.error),
        ),
      );
    } else if (isPlatformDesktop()) {
      const parentFolder =
        await window.electronAPI.getAppPath();
      await Promise.all(
        [
          "bg",
          "backgrounds",
          "songs",
          "se",
          "soundfonts",
        ].map((path) =>
          window.electronAPI.createFolder(
            parentFolder + "/" + path,
          ),
        ),
      );
    }
  }

  public static async convertFileSrc(
    src: string,
  ): Promise<string> {
    if (isPlatformPhone()) {
      return Capacitor.convertFileSrc(src);
    } else if (isPlatformDesktop()) {
      const uriResult =
        await window.electronAPI.getFileURL(src);
      return uriResult.url;
    }
    return src;
  }
}
