import {
  isPlatformDesktop,
  isPlatformPhone,
} from "src/cores/utils/util_platform";
import { Song } from "../obj/song";
import {
  Directory,
  Encoding,
  Filesystem,
} from "@capacitor/filesystem";

export interface TranslationLine {
  t: string;
  s: number;
  e: number;
}

export interface TranslationTrack {
  lang: string;
  lines: TranslationLine[];
}

export class TranslationParser {

  public static async getTranslationTrackFromSong(
    song: Song,
    preferredLang = "en",
  ): Promise<TranslationTrack | null> {
    const translationPaths = song.getTranslationPaths();

    if (!translationPaths) {
      return null;
    }

    const entries = Object.entries(translationPaths).filter(
      ([, filePath]) =>
        typeof filePath === "string" &&
        filePath.trim().length > 0,
    );

    if (entries.length === 0) {
      return null;
    }

    const preferredLower = preferredLang.toLowerCase();
    const matched =
      entries.find(
        ([lang]) => lang.toLowerCase() === preferredLower,
      ) ?? entries[0];

    if (!matched) {
      return null;
    }

    const [lang, translationPath] = matched;

    try {
      if (isPlatformPhone()) {
        const file = await Filesystem.readFile({
          path: `${song.getParentFolder()}/${translationPath}`,
          directory: Directory.External,
          encoding: Encoding.UTF8,
        });

        const parsed: TranslationLine[] = JSON.parse(
          file.data as string,
        );

        return {
          lang: lang.toUpperCase(),
          lines: Array.isArray(parsed) ? parsed : [],
        };
      } else if (isPlatformDesktop()) {
        const file = await window.electronAPI.readTextFile(
          `${song.getParentFolder()}\\${translationPath}`,
        );

        if (!file) {
          return null;
        }

        const parsed: TranslationLine[] = JSON.parse(
          file.content,
        );

        return {
          lang: lang.toUpperCase(),
          lines: Array.isArray(parsed) ? parsed : [],
        };
      }
    } catch (error) {
      console.error(
        "Error getting translations from song:",
        error,
      );

      return null;
    }

    return null;
  }

}
