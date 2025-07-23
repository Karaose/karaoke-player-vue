import { Song } from "../obj/song";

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
  public static async getJudgementsFromSong(song: Song): Promise<JudgementNode[]> {
    return window.electronAPI
      .readTextFile(song.getParentFolder() + "\\" + song.getJudgementPath())
      .then((file) => {
        if (!file) {
          return [];
        }

        try {
          const judgements: JudgementNode[] = JSON.parse(file.content);
          return judgements;
        } catch (e) {
          console.error("Failed to parse judgements:", e);
          return [];
        }
      });
  }
}
