import {
  isPlatformDesktop,
  isPlatformPhone,
} from "src/cores/utils/util_platform";
import { Song } from "../obj/song";
import { Filesystem } from "@capacitor/filesystem";
import { Directory } from "@capacitor/filesystem";
import { Encoding } from "@capacitor/filesystem";

export interface JudgementNode {
  n: number; // note number
  s: number; // start time
  e: number; // end time
  hit: boolean; // whether the note was hit
}

export interface PianoKey {
  isBlack: boolean;
  noteNumber: number;
  nodes: JudgementNode[];
}

export class JudgementParser {
  public static async getJudgementsFromSong(
    song: Song,
  ): Promise<JudgementNode[]> {
    try {
      if (isPlatformPhone()) {
        const lfile = await Filesystem.readFile({
          path: (song.getParentFolder() +
            "/" +
            song.getJudgementPath()) as string,
          directory: Directory.External,
          encoding: Encoding.UTF8,
        });

        const judgements: JudgementNode[] = JSON.parse(
          lfile.data as string,
        );
        return judgements;
      } else if (isPlatformDesktop()) {
        const file = await window.electronAPI.readTextFile(
          song.getParentFolder() +
            "\\" +
            song.getJudgementPath(),
        );
        if (!file) {
          return [];
        }

        const judgements: JudgementNode[] = JSON.parse(
          file.content,
        );
        return judgements;
      }
    } catch (error) {
      console.error(
        "Error getting judgements from song:",
        error,
      );
      return [];
    }

    return [];
  }
}
