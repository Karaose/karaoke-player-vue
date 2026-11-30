import { unzipSync } from "fflate";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { DirectoryManager } from "src/cores/managers/directory_manager";
import { SettingsManager } from "src/cores/managers/settings_manager";
import {
  isPlatformDesktop,
  isPlatformPhone,
} from "src/cores/utils/util_platform";

export interface HostSongEntry {
  id: string;
  number: number;
  title: string;
  artist: string;
  writer: string;
  charter: string;
  bpm: number;
  approved: boolean;
  reviewStatus: string;
  downloadCount: number;
  likeCount: number;
  audioType: string;
  downloadUrl: string | null;
  archiveFileName: string;
  hasLyrics: boolean;
  hasJudgements: boolean;
}

export type SongHostErrorCode =
  | "missing_host_api"
  | "invalid_host_api"
  | "missing_songs_dir"
  | "invalid_songs_dir"
  | "missing_download_url"
  | "unsupported_platform"
  | "network_error"
  | "invalid_response"
  | "install_failed";

export class SongHostError extends Error {
  public readonly code: SongHostErrorCode;

  constructor(code: SongHostErrorCode, message?: string) {
    super(message || code);
    this.name = "SongHostError";
    this.code = code;
  }
}

function getStringField(
  record: Record<string, unknown>,
  key: string,
): string | null {
  const value = record[key];

  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? trimmed : null;
}

function slugifyFolderPart(value: string): string {
  const slug = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
    .slice(0, 48);

  return slug || "song";
}

function sanitizeFolderName(value: string): string {
  const cleaned = value
    .replace(/[<>:"/\\|?*\x00-\x1f]+/g, "-")
    .replace(/\.+$/g, "")
    .replace(/^-+|-+$/g, "")
    .trim();

  if (!cleaned || cleaned === "." || cleaned === "..") {
    return "song";
  }

  return cleaned.slice(0, 100);
}

function bytesToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = "";

  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }

  return btoa(binary);
}

function normalizeZipEntries(
  rawEntries: Record<string, Uint8Array>,
): Array<{ relativePath: string; bytes: Uint8Array }> {
  const files: Array<{ parts: string[]; bytes: Uint8Array }> = [];

  for (const [entryName, bytes] of Object.entries(rawEntries)) {
    const normalized = entryName.replace(/\\/g, "/");

    if (
      !normalized ||
      normalized.endsWith("/") ||
      normalized.startsWith("__MACOSX/")
    ) {
      continue;
    }

    const parts = normalized.split("/").filter(Boolean);

    if (
      parts.length === 0 ||
      parts.some((part) => part === "." || part === "..")
    ) {
      throw new Error("Invalid archive entry path");
    }

    files.push({ parts, bytes });
  }

  if (files.length === 0) {
    throw new Error("Archive contains no files");
  }

  const firstDir =
    files[0]?.parts.length && files[0].parts.length > 1
      ? files[0].parts[0]
      : null;

  const shouldStripRoot =
    Boolean(firstDir) &&
    files.every(
      (file) => file.parts.length > 1 && file.parts[0] === firstDir,
    );

  return files.map((file) => ({
    relativePath: (shouldStripRoot
      ? file.parts.slice(1)
      : file.parts
    ).join("/"),
    bytes: file.bytes,
  }));
}

export function resolveSongsApiUrl(rawHostUrl: string): string {
  const trimmed = rawHostUrl.trim();

  if (!trimmed) {
    throw new SongHostError("missing_host_api");
  }

  let parsed: URL;

  try {
    parsed = new URL(trimmed);
  } catch {
    throw new SongHostError("invalid_host_api");
  }

  if (
    (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
    parsed.username ||
    parsed.password
  ) {
    throw new SongHostError("invalid_host_api");
  }

  const cleanPath = parsed.pathname.replace(/\/+$/, "");

  if (/\/songs?$/i.test(cleanPath)) {
    parsed.pathname = cleanPath;
  } else if (/\/api\/v1$/i.test(cleanPath)) {
    parsed.pathname = `${cleanPath}/songs`;
  } else if (!cleanPath) {
    parsed.pathname = "/api/v1/songs";
  } else {
    parsed.pathname = `${cleanPath}/songs`;
  }

  return parsed.toString();
}

function resolveDownloadUrl(
  rawUrl: string | null,
  apiUrl: string,
): string | null {
  if (!rawUrl) {
    return null;
  }

  try {
    const resolved = new URL(rawUrl, apiUrl);

    if (
      resolved.protocol !== "http:" &&
      resolved.protocol !== "https:"
    ) {
      return null;
    }

    return resolved.toString();
  } catch {
    return null;
  }
}

function normalizeSongItem(
  raw: unknown,
  apiUrl: string,
): HostSongEntry | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const item = raw as Record<string, unknown>;
  const data =
    item.data && typeof item.data === "object" && !Array.isArray(item.data)
      ? (item.data as Record<string, unknown>)
      : {};

  const id =
    getStringField(item, "id") ??
    (typeof item.number === "number" || typeof item.number === "string"
      ? String(item.number)
      : null);

  const title = getStringField(item, "title");

  if (!id || !title) {
    return null;
  }

  const numberValue = Number(item.number ?? 0);
  const rawDownloadUrl =
    getStringField(data, "downloadUrl") ??
    getStringField(data, "mediaUrl") ??
    getStringField(data, "fileUrl") ??
    getStringField(data, "url") ??
    getStringField(item, "downloadUrl");

  const archiveFileName =
    getStringField(data, "archiveFileName") ??
    `${Number.isFinite(numberValue) ? numberValue : 0}-${slugifyFolderPart(title)}.zip`;

  return {
    id,
    number: Number.isFinite(numberValue) ? numberValue : 0,
    title,
    artist: getStringField(item, "artist") ?? "",
    writer: getStringField(item, "writer") ?? "",
    charter: getStringField(item, "charter") ?? "",
    bpm: Number(item.bpm ?? 0) || 0,
    approved: Boolean(item.approved),
    reviewStatus: getStringField(item, "reviewStatus") ?? "",
    downloadCount: Number(item.downloadCount ?? 0) || 0,
    likeCount: Number(item.likeCount ?? 0) || 0,
    audioType: getStringField(data, "audioType") ?? "",
    downloadUrl: resolveDownloadUrl(rawDownloadUrl, apiUrl),
    archiveFileName,
    hasLyrics: Boolean(getStringField(data, "lyricFileName")),
    hasJudgements: Boolean(getStringField(data, "judgementFileName")),
  };
}

export async function fetchHostSongs(
  rawHostUrl: string,
  ignoreSsl = false,
): Promise<HostSongEntry[]> {
  const apiUrl = resolveSongsApiUrl(rawHostUrl);

  let ok = false;
  let status = 0;
  let text = "";

  try {
    if (isPlatformDesktop() && window.electronAPI?.fetchJson) {
      const response = await window.electronAPI.fetchJson(
        apiUrl,
        { ignoreSsl },
      );
      ok = Boolean(response?.ok);
      status = Number(response?.status ?? 0);
      text = typeof response?.text === "string" ? response.text : "";
    } else {
      const response = await fetch(apiUrl, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(20000),
      });

      ok = response.ok;
      status = response.status;
      text = await response.text();
    }
  } catch (error) {
    throw new SongHostError(
      "network_error",
      error instanceof Error ? error.message : "Network error",
    );
  }

  if (!ok) {
    throw new SongHostError(
      "network_error",
      `Request failed with status ${status}`,
    );
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(text);
  } catch {
    throw new SongHostError("invalid_response");
  }

  const list = Array.isArray(parsed)
    ? parsed
    : parsed &&
        typeof parsed === "object" &&
        Array.isArray((parsed as Record<string, unknown>).data)
      ? ((parsed as Record<string, unknown>).data as unknown[])
      : null;

  if (!list) {
    throw new SongHostError("invalid_response");
  }

  return list
    .map((entry) => normalizeSongItem(entry, apiUrl))
    .filter((entry): entry is HostSongEntry => entry !== null);
}

export async function getInstalledSongNumbers(): Promise<Set<string>> {
  const installed = new Set<string>();
  const configuredSongsPath = SettingsManager.instance().getSongsPath().trim();

  if (!configuredSongsPath) {
    return installed;
  }

  try {
    const songsPath = await DirectoryManager.getSongsPath(configuredSongsPath);
    const folders = await DirectoryManager.getSongFolders();

    await Promise.all(
      folders.map(async (folder: { name: string; path?: string }) => {
        try {
          const configPath = isPlatformPhone()
            ? `${songsPath}/${folder.name}/config.json`
            : `${folder.path}/config.json`;

          const text = isPlatformPhone()
            ? (
                await Filesystem.readFile({
                  path: configPath,
                  directory: Directory.External,
                  encoding: Encoding.UTF8,
                })
              ).data
            : (await window.electronAPI.readTextFile(configPath))?.content;

          if (typeof text !== "string") {
            return;
          }

          const config = JSON.parse(text);

          if (
            typeof config?.number === "string" ||
            typeof config?.number === "number"
          ) {
            installed.add(String(config.number).trim());
          }
        } catch {
          // Ignore unreadable folders.
        }
      }),
    );
  } catch {
    // Ignore errors when scanning installed songs.
  }

  return installed;
}

export async function downloadAndInstallSong(
  song: HostSongEntry,
  ignoreSsl = false,
): Promise<{ folderName: string }> {
  const configuredSongsPath = SettingsManager.instance().getSongsPath().trim();

  if (!configuredSongsPath) {
    throw new SongHostError("missing_songs_dir");
  }

  let songsDir: string;

  try {
    songsDir = await DirectoryManager.getSongsPath(configuredSongsPath);
    await DirectoryManager.instance().validateDirectoryPath(songsDir);
  } catch {
    throw new SongHostError("invalid_songs_dir");
  }

  if (!song.downloadUrl) {
    throw new SongHostError("missing_download_url");
  }

  const baseName = song.archiveFileName
    ? song.archiveFileName.replace(/\.zip$/i, "")
    : `${song.number}-${slugifyFolderPart(song.title)}`;

  const folderName = sanitizeFolderName(baseName);

  if (isPlatformDesktop() && window.electronAPI?.installSongZip) {
    try {
      const result = await window.electronAPI.installSongZip({
        url: song.downloadUrl,
        targetDir: songsDir,
        folderName,
        ignoreSsl,
      });

      return {
        folderName:
          typeof result?.folderName === "string"
            ? result.folderName
            : folderName,
      };
    } catch (error) {
      throw new SongHostError(
        "install_failed",
        error instanceof Error ? error.message : "Install failed",
      );
    }
  }

  if (isPlatformPhone()) {
    try {
      const response = await fetch(song.downloadUrl, {
        signal: AbortSignal.timeout(120000),
      });

      if (!response.ok) {
        throw new Error(`Download failed with status ${response.status}`);
      }

      const zipBytes = new Uint8Array(await response.arrayBuffer());
      const extracted = normalizeZipEntries(unzipSync(zipBytes));
      const cleanRoot = songsDir.replace(/[\\/]+$/, "");
      const destRoot = `${cleanRoot}/${folderName}`;

      await Filesystem.mkdir({
        path: destRoot,
        directory: Directory.External,
        recursive: true,
      });

      for (const entry of extracted) {
        const targetPath = `${destRoot}/${entry.relativePath}`;
        const lastSlash = targetPath.lastIndexOf("/");

        if (lastSlash > destRoot.length) {
          await Filesystem.mkdir({
            path: targetPath.slice(0, lastSlash),
            directory: Directory.External,
            recursive: true,
          });
        }

        await Filesystem.writeFile({
          path: targetPath,
          data: bytesToBase64(entry.bytes),
          directory: Directory.External,
        });
      }

      return { folderName };
    } catch (error) {
      throw new SongHostError(
        "install_failed",
        error instanceof Error ? error.message : "Install failed",
      );
    }
  }

  throw new SongHostError("unsupported_platform");
}
