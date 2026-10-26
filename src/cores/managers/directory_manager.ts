import { Directory } from "@capacitor/filesystem";
import { Capacitor } from "@capacitor/core";
import { Filesystem } from "@capacitor/filesystem";
import { Encoding } from "@capacitor/filesystem";
import {
  SettingsManager,
  type DirectoryPaths,
} from "./settings_manager";
import {
  isPlatformDesktop,
  isPlatformPhone,
} from "src/cores/utils/util_platform";

export interface ProjectAsset {
  name: string;
  path: string;
}
export type ProjectAssetFolder =
  | "bg"
  | "title"
  | "waiting"
  | "soundfonts";

export class DirectoryManager {
  private assets: Record<
    ProjectAssetFolder,
    ProjectAsset[]
  > = { bg: [], title: [], waiting: [], soundfonts: [] };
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

  public async getAssetDirectoryPaths(
    paths = SettingsManager.instance().getDirectoryPaths(),
  ): Promise<DirectoryPaths> {
    const songs = (
      await DirectoryManager.getSongsPath(paths.songs)
    ).replace(/[\\/]+$/, "");
    const root = /(?:^|[\\/])songs$/i.test(songs)
      ? songs.replace(/(?:^|[\\/])songs$/i, "")
      : songs;
    const base = root ? root + "/" : "";
    return {
      songs,
      bg: paths.bg.trim()
        ? await this.getCorrectPath(paths.bg.trim())
        : base + "bg",
      title: paths.title.trim()
        ? await this.getCorrectPath(paths.title.trim())
        : base + "se",
      waiting: paths.waiting.trim()
        ? await this.getCorrectPath(paths.waiting.trim())
        : base + "se",
      soundfonts: paths.soundfonts.trim()
        ? await this.getCorrectPath(paths.soundfonts.trim())
        : base + "soundfonts",
    };
  }

  public async validateDirectoryPath(
    path: string,
  ): Promise<void> {
    if (isPlatformDesktop())
      await window.electronAPI.openDirectory(path);
    else if (isPlatformPhone())
      await Filesystem.readdir({
        path,
        directory: Directory.External,
      });
  }

  public async loadProjectAssets(
    force = false,
  ): Promise<void> {
    const configured =
      SettingsManager.instance().getDirectoryPaths();
    const key = JSON.stringify(configured);
    if (!force && this.assetsPath === key)
      return this.assetsLoading ?? Promise.resolve();
    this.assetsPath = key;
    const loading = (async () => {
      const paths =
        await this.getAssetDirectoryPaths(configured);
      const audio = /\.(mp3|wav|ogg|m4a|aac|flac)$/i;
      const extensions = {
        bg: /\.(mp4|webm|m4v|mov|ogv)$/i,
        title: audio,
        waiting: audio,
        soundfonts: /\.sf[23]$/i,
      };
      const loaded = {
        bg: [],
        title: [],
        waiting: [],
        soundfonts: [],
      } as Record<ProjectAssetFolder, ProjectAsset[]>;
      const reads = new Map<
        string,
        Promise<ProjectAsset[]>
      >();
      const filesAt = (path: string) => {
        if (!reads.has(path))
          reads.set(
            path,
            this.listFiles(path).catch(() => []),
          );
        return reads.get(path)!;
      };
      await Promise.all(
        (
          ["bg", "title", "waiting", "soundfonts"] as const
        ).map(async (folder) => {
          let files = (await filesAt(paths[folder])).filter(
            (file) => extensions[folder].test(file.name),
          );
          if (
            folder === "bg" &&
            !configured.bg &&
            !files.length
          ) {
            files = (
              await filesAt(
                paths.bg.replace(/bg$/, "backgrounds"),
              )
            ).filter((file) =>
              extensions.bg.test(file.name),
            );
          }
          loaded[folder] = files.sort((a, b) =>
            a.name.localeCompare(b.name),
          );
        }),
      );
      if (this.assetsPath === key) this.assets = loaded;
    })();

    this.assetsLoading = loading;

    try {
      await loading;
    } catch (error) {
      if (this.assetsPath === key) this.assetsPath = null;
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
      if (/^(?:[a-z]:[\\/]|[\\/])/i.test(path)) return path;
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

  public async countSongs(): Promise<number> {
    const songsPath = await DirectoryManager.getSongsPath();
    const folders = await DirectoryManager.getSongFolders();
    const counts = await Promise.all(
      folders.map(async (folder: ProjectAsset) => {
        try {
          const path = `${isPlatformPhone() ? songsPath + "/" + folder.name : folder.path}/config.json`;
          const text = isPlatformPhone()
            ? (
                await Filesystem.readFile({
                  path,
                  directory: Directory.External,
                  encoding: Encoding.UTF8,
                })
              ).data
            : (await window.electronAPI.readTextFile(path))
                ?.content;
          if (typeof text !== "string") return 0;
          const config = JSON.parse(text);
          return typeof config?.title === "string" &&
            typeof config?.song_path === "string"
            ? 1
            : 0;
        } catch {
          return 0;
        }
      }),
    );
    return counts.reduce(
      (total: number, count: number) => total + count,
      0,
    );
  }

  public async getTitleFile() {
    return (
      (await this.getAssetURL(
        "title",
        SettingsManager.instance().getProjectAsset("title"),
        SettingsManager.instance().getDirectoryPaths().title
          ? undefined
          : "title",
      )) ?? ""
    );
  }

  public async getWaitingMusicFile() {
    return (
      (await this.getAssetURL(
        "waiting",
        SettingsManager.instance().getProjectAsset(
          "waiting",
        ),
        SettingsManager.instance().getDirectoryPaths()
          .waiting
          ? undefined
          : "waiting",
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
