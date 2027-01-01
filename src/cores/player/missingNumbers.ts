import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { DirectoryManager } from "src/cores/managers/directory_manager";
import { isPlatformPhone } from "src/cores/utils/util_platform";

export interface MissingNumberSong {
  folderName: string;
  configPath: string;
  title: string;
  artist: string;
  valid: boolean;
  reason?: string;
  rawConfig?: Record<string, unknown>;
}

export interface MissingNumberScanResult {
  validMissing: MissingNumberSong[];
  invalidMissing: MissingNumberSong[];
  existingNumbers: number[];
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export async function scanMissingNumberSongs(): Promise<MissingNumberScanResult> {
  const songFolders = await DirectoryManager.getSongFolders();
  const songsPath = await DirectoryManager.getSongsPath();
  const usedNumbers = new Set<number>();
  const validMissing: MissingNumberSong[] = [];
  const invalidMissing: MissingNumberSong[] = [];

  for (const songFolder of songFolders) {
    const configPath = isPlatformPhone()
      ? `${songsPath}/${songFolder.name}/config.json`
      : `${songFolder.path}\\config.json`;

    let text: string;

    try {
      if (isPlatformPhone()) {
        const file = await Filesystem.readFile({
          path: configPath,
          directory: Directory.External,
          encoding: Encoding.UTF8,
        });
        text = file.data as string;
      } else {
        const file = await window.electronAPI.readTextFile(configPath);
        text = file.content as string;
      }
    } catch {
      continue;
    }

    let parsed: unknown;

    try {
      parsed = JSON.parse(text);
    } catch {
      invalidMissing.push({
        folderName: songFolder.name,
        configPath,
        title: songFolder.name,
        artist: "",
        valid: false,
        reason: "invalid_json",
      });
      continue;
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      invalidMissing.push({
        folderName: songFolder.name,
        configPath,
        title: songFolder.name,
        artist: "",
        valid: false,
        reason: "invalid_config",
      });
      continue;
    }

    const config = parsed as Record<string, unknown>;
    const rawNumber =
      config.number === undefined || config.number === null
        ? ""
        : String(config.number).trim();

    if (rawNumber) {
      if (/^\d{1,10}$/.test(rawNumber)) {
        usedNumbers.add(Number.parseInt(rawNumber, 10));
      }

      continue;
    }

    const title = isNonEmptyString(config.title)
      ? config.title.trim()
      : songFolder.name;
    const artist = isNonEmptyString(config.artist) ? config.artist.trim() : "";
    const hasTitle = isNonEmptyString(config.title);
    const hasSongPath = isNonEmptyString(config.song_path);

    if (!hasTitle || !hasSongPath) {
      invalidMissing.push({
        folderName: songFolder.name,
        configPath,
        title,
        artist,
        valid: false,
        reason: !hasTitle ? "missing_title" : "missing_song_path",
      });
      continue;
    }

    validMissing.push({
      folderName: songFolder.name,
      configPath,
      title,
      artist,
      valid: true,
      rawConfig: config,
    });
  }

  return {
    validMissing,
    invalidMissing,
    existingNumbers: [...usedNumbers],
  };
}

export async function assignSongNumbers(
  items: MissingNumberSong[],
  numbersByPath: Record<string, string>,
): Promise<number> {
  let assigned = 0;

  for (const item of items) {
    const raw = (numbersByPath[item.configPath] ?? "").trim();

    if (!item.valid || !item.rawConfig || !/^\d{1,10}$/.test(raw)) {
      continue;
    }

    const updated = {
      ...item.rawConfig,
      number: raw,
    };
    const content = `${JSON.stringify(updated, null, 2)}\n`;

    if (isPlatformPhone()) {
      await Filesystem.writeFile({
        path: item.configPath,
        directory: Directory.External,
        encoding: Encoding.UTF8,
        data: content,
      });
    } else {
      await (
        window.electronAPI as {
          writeTextFile: (filePath: string, data: string) => Promise<unknown>;
        }
      ).writeTextFile(item.configPath, content);
    }

    assigned += 1;
  }

  return assigned;
}
