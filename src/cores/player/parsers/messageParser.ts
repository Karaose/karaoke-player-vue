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

export interface MessageNode {
  m: string;
  s: number;
  e: number;
}

export class MessageParser {
  public static async getMessagesFromSong(
    song: Song,
  ): Promise<MessageNode[]> {
    const fileName = song.getMessagePath() || "message.json";

    try {
      let content: string | null = null;

      if (isPlatformPhone()) {
        const file = await Filesystem.readFile({
          path: `${song.getParentFolder()}/${fileName}`,
          directory: Directory.External,
          encoding: Encoding.UTF8,
        });
        content = String(file.data);
      } else if (isPlatformDesktop()) {
        const file = await window.electronAPI.readTextFile(
          `${song.getParentFolder()}\\${fileName}`,
        );
        content = file ? (file.content as string) : null;
      }

      if (!content) {
        return [];
      }

      const parsed: unknown = JSON.parse(content);

      if (!Array.isArray(parsed)) {
        return [];
      }

      return parsed
        .filter((item): item is MessageNode => {
          return (
            typeof item === "object" &&
            item !== null &&
            typeof (item as Record<string, unknown>).m ===
              "string" &&
            typeof (item as Record<string, unknown>).s ===
              "number" &&
            typeof (item as Record<string, unknown>).e ===
              "number"
          );
        })
        .sort((a, b) => {
          return a.s - b.s;
        });
    } catch {
      return [];
    }
  }
}
