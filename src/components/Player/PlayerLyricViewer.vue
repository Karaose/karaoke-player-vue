<template>
  <div class="player-lyric-viewer">
    <div class="lyric-dialog">
      <div class="song-info">
        <h2 class="song-title">Lyrics</h2>
        <p
          class="song-meta"
          v-if="currentSong?.getCharter()"
        >
          Charter: {{ currentSong?.getCharter() }}
        </p>
        <p
          class="song-meta"
          v-if="currentSong?.getLyricist()"
        >
          Lyricist: {{ currentSong?.getLyricist() }}
        </p>
      </div>

      <div
        ref="lyricsContainerRef"
        class="lyrics-container"
        tabindex="-1"
      >
        <div
          v-for="(line, index) in lyrics"
          :key="index"
          :ref="(el) => setLineRef(index, el)"
          class="lyric-line"
          :class="{
            'is-current': index === activeLineIndex,
            'is-selected':
              isManualMode && index === selectedLineIndex,
          }"
        >
          <span
            v-for="(word, wordIndex) in line"
            :key="wordIndex"
            class="lyric-word"
            :class="{ active: isWordActive(word) }"
          >
            {{ word.pf ?? ""
            }}<ruby
              v-if="word.ru"
              class="lyric-ruby"
              >{{ word.t }}<rt>{{ word.ru }}</rt></ruby
            ><template v-else>{{ word.t }}</template
            >{{ word.sf ?? "" }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import "./PlayerLyricViewer.scss";
import {
  computed,
  defineComponent,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  watch,
  type ComponentPublicInstance,
} from "vue";
import { Player } from "src/cores/player/init";
import type { Song } from "src/cores/player/obj/song";
import { LyricParser } from "src/cores/player/parsers/lyricParser";
import globalEvent from "src/cores/global_events";

interface LyricWord {
  t: string;
  pf?: string;
  sf?: string;
  ru?: string;
  s: number;
  e: number;
}

export default defineComponent({
  name: "PlayerLyricViewer",

  setup(props, { emit }) {
    const player = Player.instance();
    const animationFrameRef = ref<number>(0);
    const currentTime = ref<number>(0);
    const currentSong = ref<Song | null>(null);
    const lyrics = ref<LyricWord[][]>([]);
    const isMounted = ref(false);
    const lyricsContainerRef = ref<HTMLElement | null>(
      null,
    );
    const lineElements = ref<(HTMLElement | null)[]>([]);
    const isManualMode = ref(false);
    const selectedLineIndex = ref(-1);
    let snapBackTimer: ReturnType<
      typeof setTimeout
    > | null = null;
    const SNAP_BACK_DELAY_MS = 10000;

    const setLineRef = (
      index: number,
      el: Element | ComponentPublicInstance | null,
    ) => {
      lineElements.value[index] =
        el instanceof HTMLElement ? el : null;
    };

    const activeLineIndex = computed((): number => {
      const lines = lyrics.value;
      const t = currentTime.value;

      if (lines.length === 0) {
        return -1;
      }

      let lastStarted = -1;

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        if (!line || line.length === 0) {
          continue;
        }

        const start = line[0]!.s;
        const end = line[line.length - 1]!.e;

        if (t >= start && t <= end) {
          return i;
        }

        if (t >= start) {
          lastStarted = i;
        }
      }

      return lastStarted;
    });

    const scrollToLine = (
      index: number,
      behavior: ScrollBehavior = "smooth",
    ) => {
      if (index < 0) {
        return;
      }

      const container = lyricsContainerRef.value;
      const lineEl = lineElements.value[index];

      if (!container || !lineEl) {
        return;
      }

      const containerRect =
        container.getBoundingClientRect();
      const lineRect = lineEl.getBoundingClientRect();
      const offsetTop =
        lineRect.top -
        containerRect.top +
        container.scrollTop;
      const targetTop = Math.max(
        0,
        offsetTop -
          container.clientHeight / 2 +
          lineEl.offsetHeight / 2,
      );

      container.scrollTo({
        top: targetTop,
        behavior,
      });
    };

    const clearSnapBackTimer = () => {
      if (snapBackTimer !== null) {
        clearTimeout(snapBackTimer);
        snapBackTimer = null;
      }
    };

    const snapBackToCurrent = () => {
      clearSnapBackTimer();
      isManualMode.value = false;
      selectedLineIndex.value = -1;

      if (activeLineIndex.value >= 0) {
        scrollToLine(activeLineIndex.value, "smooth");
      }
    };

    const resetSnapBackTimer = () => {
      clearSnapBackTimer();
      snapBackTimer = setTimeout(() => {
        snapBackToCurrent();
      }, SNAP_BACK_DELAY_MS);
    };

    const moveSelection = (delta: number) => {
      const total = lyrics.value.length;

      if (total === 0) {
        return;
      }

      if (!isManualMode.value) {
        isManualMode.value = true;
        const base =
          activeLineIndex.value >= 0
            ? activeLineIndex.value
            : 0;
        selectedLineIndex.value = Math.min(
          total - 1,
          Math.max(0, base + delta),
        );
      } else {
        selectedLineIndex.value = Math.min(
          total - 1,
          Math.max(0, selectedLineIndex.value + delta),
        );
      }

      scrollToLine(selectedLineIndex.value, "smooth");
      resetSnapBackTimer();
    };

    const jumpSelection = (index: number) => {
      const total = lyrics.value.length;

      if (total === 0) {
        return;
      }

      isManualMode.value = true;
      selectedLineIndex.value = Math.min(
        total - 1,
        Math.max(0, index),
      );
      scrollToLine(selectedLineIndex.value, "smooth");
      resetSnapBackTimer();
    };

    const isWordActive = (word: LyricWord): boolean => {
      return currentTime.value >= word.s;
    };

    const updateLyrics = () => {
      if (!isMounted.value) {
        return;
      }

      currentTime.value =
        player.getProcessor()?.getCurrentPlaybackTime() ||
        0;
      animationFrameRef.value =
        requestAnimationFrame(updateLyrics);
    };

    const parseLyrics = async (
      song: Song | null,
    ): Promise<LyricWord[][]> => {
      if (!song) {
        return [];
      }
      try {
        const frameObj =
          await LyricParser.parseLyricFramesFromSong(song);
        return frameObj.lyricGroups || [];
      } catch (error) {
        console.error("Error parsing lyrics:", error);
        return [];
      }
    };

    const loadSongLyrics = async () => {
      const song = player.getPlayingSong();
      lineElements.value = [];
      clearSnapBackTimer();
      isManualMode.value = false;
      selectedLineIndex.value = -1;

      if (song) {
        currentSong.value = song;
        lyrics.value = await parseLyrics(song);
        await nextTick();

        if (activeLineIndex.value >= 0) {
          scrollToLine(activeLineIndex.value, "auto");
        }
      } else {
        currentSong.value = null;
        lyrics.value = [];
      }
    };

    const onSongPlayed = () => {
      void loadSongLyrics();
    };

    const close = () => {
      emit("close");
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key;

      if (
        key === "Escape" ||
        key === "Backspace" ||
        key === "GoBack" ||
        key === "BrowserBack"
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();

        if (!event.repeat) {
          close();
        }

        return;
      }

      if (key === "ArrowUp") {
        event.preventDefault();
        event.stopImmediatePropagation();
        moveSelection(-1);
        return;
      }

      if (key === "ArrowDown") {
        event.preventDefault();
        event.stopImmediatePropagation();
        moveSelection(1);
        return;
      }

      if (key === "PageUp") {
        event.preventDefault();
        event.stopImmediatePropagation();
        moveSelection(-5);
        return;
      }

      if (key === "PageDown") {
        event.preventDefault();
        event.stopImmediatePropagation();
        moveSelection(5);
        return;
      }

      if (key === "Home") {
        event.preventDefault();
        event.stopImmediatePropagation();
        jumpSelection(0);
        return;
      }

      if (key === "End") {
        event.preventDefault();
        event.stopImmediatePropagation();
        jumpSelection(lyrics.value.length - 1);
      }
    };

    watch(activeLineIndex, (nextIndex) => {
      if (!isManualMode.value && nextIndex >= 0) {
        scrollToLine(nextIndex, "smooth");
      }
    });

    onMounted(() => {
      isMounted.value = true;
      void loadSongLyrics();
      globalEvent.on("player_song_played", onSongPlayed);
      window.addEventListener("keydown", handleKeyDown, {
        capture: true,
      });
      animationFrameRef.value =
        requestAnimationFrame(updateLyrics);
    });

    onUnmounted(() => {
      isMounted.value = false;
      clearSnapBackTimer();
      globalEvent.off("player_song_played", onSongPlayed);
      window.removeEventListener("keydown", handleKeyDown, {
        capture: true,
      });

      if (animationFrameRef.value) {
        cancelAnimationFrame(animationFrameRef.value);
      }
    });

    return {
      currentSong,
      lyrics,
      lyricsContainerRef,
      setLineRef,
      activeLineIndex,
      isManualMode,
      selectedLineIndex,
      currentTime,
      isWordActive,
      close,
    };
  },
});
</script>
