<template>
  <div class="song-queue-bar">
    <div
      class="content"
      :style="{
        display:
          !playingSong && songs.length === 0
            ? 'none'
            : 'block',
      }"
    >
      <div class="container">
        <div class="queue-list">
          <div
            v-if="playingSong"
            class="queue-item queue-play"
          >
            {{ playingSong.getNumber() }}
          </div>

          <div
            v-for="(song, index) in songs"
            :key="index"
            class="queue-item"
          >
            <p :class="{ 'queue-next': index == 0 }">
              {{ song.getNumber() }}
            </p>
          </div>
        </div>
      </div>
      <div class="meta-row">
        <div class="meta-container">
          <div class="current-song">
            <p v-if="playingSong">
              {{ $t("player.current_song") }}
              <q-icon
                class="microphone-status"
                :name="
                  microphoneActive ? 'mic' : 'mic_off'
                "
                role="img"
                :aria-label="
                  $t(
                    microphoneActive
                      ? 'player.microphone_active'
                      : 'player.microphone_inactive',
                  )
                "
                :title="
                  $t(
                    microphoneActive
                      ? 'player.microphone_active'
                      : 'player.microphone_inactive',
                  )
                "
              />: {{ playingSong.getTitle() }} ({{
                formatTime(currentTime)
              }}
              /
              {{ formatTime(midiPlayer.getDuration() || 0) }})
            </p>
            <p v-else>None</p>
          </div>
          <p
            v-if="speed > 1"
            class="speed"
          >
            {{ speed }}x
          </p>
          <p
            v-if="playingSong && muted"
            class="muted-badge"
            role="status"
          >
            <q-icon name="volume_off" />
            {{ $t("player.muted") }}
          </p>
        </div>
        <div
          v-if="currentTranslation"
          class="translation-container"
        >
          <span
            v-if="translationLang"
            class="translation-badge"
          >
            {{ translationLang }}
          </span>
          <span class="translation-text">
            {{ currentTranslation }}
          </span>
        </div>
      </div>
      <div
        id="player-song-selection"
        class="song-selection-slot"
      ></div>
    </div>
  </div>
</template>

<script>
import {
  computed,
  ref,
  onMounted,
  onUnmounted,
} from "vue";
import { Player } from "src/cores/player/init";
import { TranslationParser } from "src/cores/player/parsers/translationParser";
import "./PlayerSongQueueBar.scss";
import globalEvent from "src/cores/global_events";

export default {
  name: "SongQueueBar",
  props: {
    microphoneActive: { type: Boolean, default: false },
  },

  setup() {
    const playingSong = ref(null);
    const songs = ref([]);
    const translations = ref([]);
    const translationLang = ref("");
    const currentTime = ref(0);
    const speed = ref(1);
    const muted = ref(false);
    const animationRef = ref(null);
    const midiPlayer = Player.instance();
    let translationLoadToken = 0;

    const currentTranslation = computed(() => {
      if (translations.value.length === 0) {
        return "";
      }

      const active = translations.value.find(
        (item) =>
          currentTime.value >= item.s &&
          currentTime.value <= item.e,
      );

      return active ? active.t : "";
    });

    const loadTranslations = async (song) => {
      const token = ++translationLoadToken;

      if (!song) {
        translations.value = [];
        translationLang.value = "";
        return;
      }

      const selectedLang =
        midiPlayer.getSelectedTranslationLang();

      if (!selectedLang) {
        translations.value = [];
        translationLang.value = "";
        return;
      }

      const track =
        await TranslationParser.getTranslationTrackFromSong(
          song,
          selectedLang,
        );

      if (token === translationLoadToken) {
        translations.value = track ? track.lines : [];
        translationLang.value = track ? track.lang : "";
      }
    };

    // Format seconds to MM:ss

    const formatTime = (seconds) => {
      const mins = Math.floor(seconds / 60);
      const secs = Math.floor(seconds % 60);
      return `${mins.toString().padStart(2, "0")}:${secs
        .toString()
        .padStart(2, "0")}`;
    };

    const updateTime = () => {
      const processor = midiPlayer?.getProcessor();
      if (processor) {
        currentTime.value =
          processor.getCurrentPlaybackTime();
      }
      animationRef.value =
        requestAnimationFrame(updateTime);
    };

    const onSongAdded = (event) => {
      songs.value = Array.isArray(event.queueSongs)
        ? [...event.queueSongs]
        : [];
    };

    const onQueueClear = () => {
      songs.value = [];
    };

    const onSongUpdated = (event) => {
      songs.value = [...event.queueSongs];
    };

    const onSongPlay = (event) => {
      playingSong.value = event.song;
      songs.value = event.queueSongs;
      void loadTranslations(event.song);
    };

    const onSpeedChanged = (event) => {
      speed.value = event.speed;
    };

    const onMuteChanged = (event) => {
      muted.value = event.muted;
    };

    const onSongStopped = (event) => {
      playingSong.value = null;
      songs.value = event.queueSongs || [];
      translationLoadToken++;
      translations.value = [];
      translationLang.value = "";
    };

    onMounted(() => {
      globalEvent.on("player_song_played", onSongPlay);
      globalEvent.on("player_song_stopped", onSongStopped);
      globalEvent.on("song_queue_added", onSongAdded);
      globalEvent.on("song_queue_clear", onQueueClear);
      globalEvent.on("song_queue_updated", onSongUpdated);
      globalEvent.on(
        "player_song_speed_changed",
        onSpeedChanged,
      );
      globalEvent.on(
        "player_song_mute_changed",
        onMuteChanged,
      );

      muted.value = Boolean(midiPlayer?.isMuted());

      const currentSong = midiPlayer?.getPlayingSong();
      if (currentSong) {
        playingSong.value = currentSong;
        void loadTranslations(currentSong);
      }

      animationRef.value =
        requestAnimationFrame(updateTime);
    });

    onUnmounted(() => {
      globalEvent.off("player_song_played", onSongPlay);
      globalEvent.off("player_song_stopped", onSongStopped);
      globalEvent.off("song_queue_added", onSongAdded);
      globalEvent.off("song_queue_clear", onQueueClear);
      globalEvent.off("song_queue_updated", onSongUpdated);
      globalEvent.off(
        "player_song_speed_changed",
        onSpeedChanged,
      );
      globalEvent.off(
        "player_song_mute_changed",
        onMuteChanged,
      );

      if (animationRef.value) {
        cancelAnimationFrame(animationRef.value);
      }

      playingSong.value = null;
      songs.value = [];
      translationLoadToken++;
      translations.value = [];
      translationLang.value = "";
    });

    return {
      playingSong,
      songs,
      currentTranslation,
      translationLang,
      currentTime,
      speed,
      muted,
      formatTime,
      midiPlayer,
    };
  },

};
</script>
