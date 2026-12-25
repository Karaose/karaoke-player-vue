<template>
  <div class="player-lyric-viewer">
    <div
      class="dialog-backdrop"
      @click="close"
    ></div>
    <div class="lyric-dialog">
      <button
        class="close-button"
        @click="close"
      >
        x
      </button>

      <div class="song-info">
        <h2 class="song-title">
          {{
            currentSong?.getTitle() || "No song selected"
          }}
        </h2>
        <p class="song-artist">
          Artist:
          {{ currentSong?.getArtist() || "Unknown artist" }}
        </p>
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

      <div class="lyrics-container">
        <div
          v-for="(line, index) in lyrics"
          :key="index"
          class="lyric-line"
        >
          <span
            v-for="(word, wordIndex) in line"
            :key="wordIndex"
            class="lyric-word"
            :class="{ active: isWordActive(word) }"
          >
            {{ word.pf ?? "" }}<ruby v-if="word.ru" class="lyric-ruby"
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
  defineComponent,
  ref,
  onMounted,
  onUnmounted,
  watch,
} from "vue";
import { Player } from "src/cores/player/init";
import type { Song } from "src/cores/player/obj/song";
import { LyricParser } from "src/cores/player/parsers/lyricParser";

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
      if (song) {
        currentSong.value = song;
        lyrics.value = await parseLyrics(song);
      }
    };

    const close = () => {
      emit("close");
    };

    onMounted(() => {
      isMounted.value = true;
      loadSongLyrics();
      animationFrameRef.value =
        requestAnimationFrame(updateLyrics);
    });

    onUnmounted(() => {
      isMounted.value = false;
      if (animationFrameRef.value) {
        cancelAnimationFrame(animationFrameRef.value);
      }
    });

    return {
      currentSong,
      lyrics,
      currentTime,
      isWordActive,
      close,
    };
  },

});
</script>
