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
        </div>
        <div
          v-if="currentTranslation"
          class="translation-container"
          :class="{
            'with-bg': showTranslationBackground,
          }"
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
        v-if="songs.length > 0 || !hideEmptyQueue"
        class="below-meta-row"
      >
        <div class="queue-window">
          <div class="queue-window-header">
            {{
              $t("player.queue.in_queue", {
                count: songs.length,
              })
            }}
          </div>
          <div class="queue-table-wrapper">
            <table class="queue-table">
              <thead>
                <tr>
                  <th class="col-number">
                    {{ $t("player.queue.song_no") }}
                  </th>
                  <th class="col-name">
                    {{ $t("player.queue.name") }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="(song, index) in songs"
                  :key="`${song.getNumber()}-${index}`"
                  :class="{ 'queue-next': index === 0 }"
                >
                  <td class="col-number">
                    {{ formatSongNumber(song.getNumber()) }}
                  </td>
                  <td class="col-name">
                    {{ song.getTitle() }}
                  </td>
                </tr>
                <tr v-if="songs.length === 0">
                  <td
                    colspan="2"
                    class="queue-empty"
                  >
                    {{ $t("player.queue.empty") }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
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
import { SettingsManager } from "src/cores/managers/settings_manager";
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
    const showTranslationBackground = ref(
      SettingsManager.instance().getTranslationBackground(),
    );
    const hideEmptyQueue = ref(
      SettingsManager.instance().getHideEmptyQueue(),
    );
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

    const MAX_SONG_NUMBER_DIGITS = 10;

    const formatSongNumber = (number) => {
      const digits = String(number ?? "").trim();

      if (/^\d+$/.test(digits)) {
        return digits
          .slice(-MAX_SONG_NUMBER_DIGITS)
          .padStart(MAX_SONG_NUMBER_DIGITS, "0");
      }

      return digits;
    };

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

    const onTranslationBackgroundChanged = ({
      enabled,
    }) => {
      showTranslationBackground.value = Boolean(enabled);
    };

    const onHideEmptyQueueChanged = ({ enabled }) => {
      hideEmptyQueue.value = Boolean(enabled);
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
      globalEvent.on(
        "player_translation_background_changed",
        onTranslationBackgroundChanged,
      );
      globalEvent.on(
        "player_hide_empty_queue_changed",
        onHideEmptyQueueChanged,
      );

      muted.value = Boolean(midiPlayer?.isMuted());
      showTranslationBackground.value =
        SettingsManager.instance().getTranslationBackground();
      hideEmptyQueue.value =
        SettingsManager.instance().getHideEmptyQueue();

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
      globalEvent.off(
        "player_translation_background_changed",
        onTranslationBackgroundChanged,
      );
      globalEvent.off(
        "player_hide_empty_queue_changed",
        onHideEmptyQueueChanged,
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
      showTranslationBackground,
      hideEmptyQueue,
      currentTime,
      speed,
      muted,
      formatSongNumber,
      formatTime,
      midiPlayer,
    };
  },

};
</script>
