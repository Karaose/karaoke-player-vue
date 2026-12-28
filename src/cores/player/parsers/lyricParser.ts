import {
  isPlatformDesktop,
  isPlatformPhone,
} from "src/cores/utils/util_platform";
import { Song } from "../obj/song";
import { Filesystem } from "@capacitor/filesystem";
import { Directory } from "@capacitor/filesystem";
import { Encoding } from "@capacitor/filesystem";

export interface LyricNode {
  pf?: string;
  sf?: string;
  ru?: string;
  t: string;
  s: number;
  e: number;
}

export type LyricNodeGroup = LyricNode[];

export interface LyricFrame {
  type:
    | "title_show"
    | "title_hide"
    | "setup"
    | "countdown"
    | "lyric_top"
    | "lyric_bottom"
    | "cooldown_start"
    | "cooldown_end";
  time: number;
  lineIndex?: number;
  countdownFrom?: number;
  metadata?: {
    title: string;
    artist?: string;
    charter?: string;
    lyricist?: string;
  };
  available: boolean;
}

export class LyricParser {
  public static async parseLyricFramesFromSong(
    song: Song,
    minIntroSeconds = 0,
  ): Promise<{
    lyricGroups: LyricNodeGroup[];
    frames: LyricFrame[];
    firstLyricStart: number;
    preRollSeconds: number;
  }> {
    let fileContent: string | null = null;
    if (isPlatformPhone()) {
      let lfile = await Filesystem.readFile({
        path: (song.getParentFolder() +
          "/" +
          song.getLyricPath()) as string,
        directory: Directory.External,
        encoding: Encoding.UTF8,
      });
      console.log(lfile);
      fileContent = lfile.data as string;
    } else if (isPlatformDesktop()) {
      const file = await window.electronAPI.readTextFile(
        song.getParentFolder() + "\\" + song.getLyricPath(),
      );

      if (file) {
        fileContent = file.content as string;
      }
    }

    if (!fileContent) {
      return {
        lyricGroups: [],
        frames: [],
        firstLyricStart: 0,
        preRollSeconds: 0,
      };
    }

    try {
      const lyricGroups: LyricNodeGroup[] =
        JSON.parse(fileContent);
      const firstLyricStart =
        lyricGroups[0]?.[0]?.s ?? 0;
      const COUNTDOWN_SECONDS = 3;
      const requiredLeadSeconds =
        Math.max(0, minIntroSeconds) + COUNTDOWN_SECONDS;
      const preRollSeconds =
        lyricGroups.length > 0
          ? Math.max(
              0,
              requiredLeadSeconds - firstLyricStart,
            )
          : 0;
      const frames = this.createLyricFrames(
        song,
        lyricGroups,
        preRollSeconds,
      );

      return {
        lyricGroups,
        frames,
        firstLyricStart,
        preRollSeconds,
      };
    } catch (e) {
      console.error("Failed to parse lyrics:", e);
      return {
        lyricGroups: [],
        frames: [],
        firstLyricStart: 0,
        preRollSeconds: 0,
      };
    }
  }

  private static createLyricFrames(
    song: Song,
    groups: LyricNodeGroup[],
    preRollSeconds = 0,
  ): LyricFrame[] {
    const frames: LyricFrame[] = [];

    if (groups.length === 0) return frames;

    const firstGroup = groups[0];
    const firstGroupStartTime = firstGroup?.[0]?.s || 0;
    const effectiveStart = -preRollSeconds;
    const totalLead = firstGroupStartTime + preRollSeconds;

    // Title frames
    if (totalLead >= 3 || preRollSeconds > 0) {
      frames.push({
        type: "title_show",
        time: effectiveStart,
        metadata: {
          title: song.getTitle() || "Unknown title",
          artist: song.getArtist() || "Unknown artist",
          charter: song.getCharter() || "Unknown charter",
          lyricist:
            song.getLyricist() || "Unknown lyricist",
        },
        available: true,
      });

      const titleHideTime = Math.max(
        effectiveStart,
        firstGroupStartTime - Math.min(3, totalLead),
      );
      frames.push({
        type: "title_hide",
        time: titleHideTime,
        available: true,
      });
    }

    // Countdown frames
    const countdownableGroups = groups
      .filter((g, i, arr) => {
        if (!g || g.length === 0) return false;
        const lastGroup = arr[i - 1];
        return (
          lastGroup === undefined ||
          (lastGroup.length > 0 &&
            g[0].s - lastGroup[lastGroup.length - 1]?.e > 8)
        );
      })
      .map((g) => g[0]?.s || 0);

    for (
      let i = 0;
      i < countdownableGroups.length;
      i += 1
    ) {
      for (let j = 3; j >= 0; j -= 1) {
        const t = countdownableGroups[i] - j;
        if (i === 0 && t < effectiveStart) {
          continue;
        }
        frames.push({
          type: "countdown",
          time: t,
          countdownFrom: j,
          available: true,
        });
      }
    }

    // Initial lyric frames
    const initialLyricTime =
      totalLead >= 3 || preRollSeconds > 0
        ? Math.max(effectiveStart, firstGroupStartTime - 3)
        : effectiveStart;
    if (groups.length >= 1 && groups[0]) {
      frames.push({
        type: "lyric_top",
        time: initialLyricTime,
        lineIndex: 0,
        available: true,
      });
    }

    if (groups.length >= 2 && groups[1]) {
      frames.push({
        type: "lyric_bottom",
        time: initialLyricTime,
        lineIndex: 1,
        available: true,
      });
    }

    let flipped = false;
    for (let i = 2; i < groups.length; i++) {
      const prevGroup = groups[i - 1];
      const currentGroup = groups[i];

      if (
        !prevGroup ||
        prevGroup.length === 0 ||
        !currentGroup ||
        currentGroup.length === 0
      ) {
        continue;
      }

      const prevGroupEndTime =
        prevGroup[prevGroup.length - 1]?.e || 0;
      const currentGroupStartTime = currentGroup[0]?.s || 0;
      const timeDiff =
        currentGroupStartTime - prevGroupEndTime;

      // Handle cooldown between groups
      if (timeDiff > 8) {
        const cooldownStartTime = prevGroupEndTime + 3;
        const cooldownEndTime = currentGroupStartTime - 3;

        frames.push({
          type: "cooldown_start",
          time: cooldownStartTime,
          available: true,
        });

        frames.push({
          type: "cooldown_end",
          time: cooldownEndTime,
          available: true,
        });

        // After cooldown, reset the flip state and add both lines
        frames.push({
          type: "lyric_top",
          time: cooldownEndTime,
          lineIndex: i,
          available: true,
        });

        if (i + 1 < groups.length && groups[i + 1]) {
          frames.push({
            type: "lyric_bottom",
            time: cooldownEndTime,
            lineIndex: i + 1,
            available: true,
          });
          i++;
        }
        flipped = false;
      } else {
        const transitionTime =
          prevGroup[0]?.s +
          (prevGroup[prevGroup.length - 1]?.e -
            prevGroup[0]?.s) /
            2;

        if (!flipped) {
          frames.push({
            type: "lyric_top",
            time: transitionTime,
            lineIndex: i,
            available: true,
          });
        } else {
          frames.push({
            type: "lyric_bottom",
            time: transitionTime,
            lineIndex: i,
            available: true,
          });
        }
        flipped = !flipped;
      }
    }

    return frames.sort((a, b) => a.time - b.time);
  }
}
