<template>
  <div class="player-comp">
    <div
      v-if="showLoading"
      class="loading-container"
    >
      <PlayerLoading />
    </div>
    <div
      class="content-container"
      v-if="!showLoading"
    >
      <PlayerBackground />
      <div class="run-view">
        <div
          v-if="muted || speed > 1 || showJudgementCue"
          class="player-top-status"
          aria-live="polite"
        >
          <span
            v-if="muted"
            class="status-icon status-icon--muted"
            role="status"
            :title="$t('player.muted')"
            :aria-label="$t('player.muted')"
          >
            <q-icon name="volume_off" />
          </span>
          <span
            v-if="speed > 1"
            class="status-icon status-icon--speed"
            role="status"
            :title="`${speed}x`"
            :aria-label="`${speed}x`"
          >
            <q-icon name="fast_forward" />
          </span>
          <span
            v-if="showJudgementCue"
            class="status-icon status-icon--piano"
            role="status"
            :title="$t('player.shortcuts.piano_cue')"
            :aria-label="$t('player.shortcuts.piano_cue')"
          >
            <q-icon name="piano" />
          </span>
        </div>
        <PlayerPitchDetector
          @microphone-change="microphoneActive = $event"
        />
        <PlayerSongFinder
          v-if="showSongFinder"
          @close="closeSongFinder"
        />
        <PlayerTimeOverride
          v-if="showTimeOverride"
          @close="closeTimeOverride"
        />
        <div class="content">
          <PlayerSongQueueBar
            :microphone-active="microphoneActive"
          />
          <div>
            <PlayerSongSelector
              ref="songSelectorRef"
              :disabled="
                showExitDialog ||
                showSongFinder ||
                showTimeOverride ||
                showScoreView ||
                showTranslationDialog
              "
              @numpad-change="showSongNumpad = $event"
              @active-change="handleSongSelectActiveChange"
            />
          </div>
          <div>
            <PlayerSongLyrics />
          </div>
        </div>
        <PlayerLyricViewer
          v-if="showLyricViewer"
          @close="closeLyricViewer"
        />
      </div>
      <div
        class="score-view"
        v-if="showScoreView"
      >
        <PlayerScoreView :score="currentScore" />
      </div>
      <div
        v-if="paused"
        class="player-paused-status"
        role="status"
      >
        <q-icon name="pause" /> {{ $t("player.paused") }}
      </div>
      <div
        v-if="showCueIndicator"
        class="player-cue-indicator"
        role="status"
        aria-live="polite"
      >
        <q-icon
          :name="showJudgementCue ? 'piano' : 'piano_off'"
        />
        <span>
          {{ $t("player.shortcuts.piano_cue") }}:
          {{
            $t(
              showJudgementCue
                ? "settings.on"
                : "settings.off",
            )
          }}
        </span>
      </div>
      <FpsCounter />
      <ConfirmExit
        v-if="showExitDialog"
        @confirm="handleConfirm"
        @cancel="closeExitDialog"
      />
      <PlayerTranslationDialog
        v-if="showTranslationDialog"
        :song-title="translationPromptTitle"
        :languages="translationPromptLanguages"
        @select="handleTranslationSelect"
      />
      <footer
        v-if="
          showKeyboardHints &&
          !showExitDialog &&
          !showScoreView &&
          !showTranslationDialog
        "
        class="player-keyboard-hints"
        :aria-label="$t('player.shortcuts.controls')"
      >
        <KeyboardLabel
          key-label="0-9"
          :label="$t('player.shortcuts.song_number')"
        />
        <KeyboardLabel
          icon="keyboard_return"
          :label="$t('player.shortcuts.queue_song')"
        />
        <KeyboardLabel
          key-label="F"
          :label="$t('player.shortcuts.find_song')"
        />
        <KeyboardLabel
          key-label="P"
          :label="
            $t(paused ? 'player.resume' : 'player.pause')
          "
        />
        <KeyboardLabel
          key-label="X"
          :label="$t('player.shortcuts.speed')"
        />
        <KeyboardLabel
          key-label="N"
          :label="$t('player.shortcuts.next_song')"
        />
        <KeyboardLabel
          key-label="L"
          :label="$t('player.shortcuts.lyrics')"
        />
        <KeyboardLabel
          key-label="D"
          :label="$t('player.shortcuts.seek_override')"
        />
        <KeyboardLabel
          key-label="J"
          :label="$t('player.shortcuts.judgement')"
        />
        <KeyboardLabel
          key-label="S"
          :label="$t('player.shortcuts.piano_cue')"
        />
        <KeyboardLabel
          key-label="M"
          :label="
            $t(
              muted
                ? 'player.shortcuts.unmute'
                : 'player.shortcuts.mute',
            )
          "
        />
        <KeyboardLabel
          key-label="Esc"
          :label="$t('player.shortcuts.exit')"
        />
      </footer>
    </div>
  </div>
</template>

<script lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import PlayerBackground from "./PlayerBackground.vue";
import PlayerSongSelector from "./PlayerSongSelector.vue";
import ConfirmExit from "../ConfirmExit/ConfirmExit.vue";
import "./PlayerComp.scss";
import PlayerSongQueueBar from "./PlayerSongQueueBar.vue";
import { Player } from "src/cores/player/init";
import PlayerSongFinder from "./PlayerSongFinder.vue";
import PlayerSongLyrics from "./PlayerSongLyrics.vue";
import PlayerLyricViewer from "./PlayerLyricViewer.vue";
import PlayerTimeOverride from "./PlayerTimeOverride.vue";
import PlayerLoading from "./PlayerLoading.vue";
import globalEvent from "src/cores/global_events";
import { AudioManager } from "src/cores/managers/audio_manager";
import PlayerPitchDetector from "./PlayerPitchDetector.vue";
import PlayerScoreView from "./PlayerScoreView.vue";
import PlayerTranslationDialog from "./PlayerTranslationDialog.vue";
import { Song } from "src/cores/player/obj/song";
import KeyboardLabel from "src/commons/KeyboardLabel.vue";
import FpsCounter from "src/commons/FpsCounter.vue";
import { remoteKey } from "src/cores/utils/remote_key";
import { App } from "@capacitor/app";
import {
  Capacitor,
  type PluginListenerHandle,
} from "@capacitor/core";

export default {
  name: "PlayerComp",
  components: {
    KeyboardLabel,
    FpsCounter,
    PlayerLyricViewer,
    PlayerTimeOverride,
    PlayerBackground,
    PlayerSongQueueBar,
    PlayerSongSelector,
    PlayerSongFinder,
    PlayerSongLyrics,
    PlayerLoading,
    PlayerPitchDetector,
    PlayerScoreView,
    PlayerTranslationDialog,
    ConfirmExit,
  },

  setup() {
    const router = useRouter();
    const paused = ref(false);
    const muted = ref(false);
    const speed = ref(1);

    const onPauseChanged = (event: { paused: boolean }) => {
      paused.value = event.paused;
    };

    const onMuteChanged = (event: { muted: boolean }) => {
      muted.value = event.muted;
    };

    const onSpeedChanged = (event: { speed: number }) => {
      speed.value = event.speed;
    };

    const resetPause = () => {
      paused.value = false;
    };

    const microphoneActive = ref(false);

    let androidBackListener:
      | PluginListenerHandle
      | undefined;
    let alive = true;
    const showExitDialog = ref(false);
    const showLoading = ref(true);
    const showSongFinder = ref(false);
    const showSongNumpad = ref(false);
    const songSelectActive = ref(false);
    const songSelectorRef = ref<{
      closeNumpad: () => void;
      dismiss: () => void;
    } | null>(null);
    const showLyricViewer = ref<boolean>(false);
    const showTimeOverride = ref<boolean>(false);
    const showJudgement = ref(false);
    const showJudgementCue = ref(false);
    const showCueIndicator = ref(false);
    let cueIndicatorTimeout: number | undefined;
    const showScoreView = ref(false);
    const currentScore = ref(0);
    const showTranslationDialog = ref(false);
    const translationPromptTitle = ref("");
    const translationPromptLanguages = ref<string[]>([]);
    let translationPromptResolve:
      | ((lang: string | null) => void)
      | null = null;

    const handleTranslationSelectRequest = (event: {
      song: Song;
      languages: string[];
      resolve: (lang: string | null) => void;
    }) => {
      translationPromptTitle.value =
        event.song.getTitle() || "";
      translationPromptLanguages.value = [
        ...event.languages,
      ];
      translationPromptResolve = event.resolve;
      showTranslationDialog.value = true;
    };

    const handleTranslationSelect = (
      lang: string | null,
    ) => {
      showTranslationDialog.value = false;
      translationPromptTitle.value = "";
      translationPromptLanguages.value = [];

      if (translationPromptResolve) {
        const resolve = translationPromptResolve;
        translationPromptResolve = null;
        resolve(lang);
      }
    };

    const showKeyboardHints = ref(false);
    let hintsTimeout: number | undefined;

    const refreshKeyboardHints = () => {
      showKeyboardHints.value = true;
      window.clearTimeout(hintsTimeout);

      hintsTimeout = window.setTimeout(() => {
        showKeyboardHints.value = false;
        hintsTimeout = undefined;
      }, 3000);

    };

    let scoreTimeout:
      | string
      | number
      | NodeJS.Timeout
      | null
      | undefined = null;
    const SCORE_TIMER = 7000; //Hide after 7 seconds

    const openExitDialog = () => {
      showExitDialog.value = true;
    };

    const closeExitDialog = () => {
      showExitDialog.value = false;
    };

    const setJudgementVisible = (visible: boolean) => {
      if (showJudgement.value === visible) {
        return;
      }

      showJudgement.value = visible;
      globalEvent.emit("player_toggle_judgement", {
        show: visible,
      });
    };

    const handleSongSelectActiveChange = (
      active: boolean,
    ) => {
      songSelectActive.value = active;

      if (active) {
        showSongFinder.value = false;
        showLyricViewer.value = false;
        showTimeOverride.value = false;
        setJudgementVisible(false);
      }
    };

    const openSongFinder = () => {
      songSelectorRef.value?.dismiss();
      showLyricViewer.value = false;
      showTimeOverride.value = false;
      setJudgementVisible(false);
      showSongFinder.value = true;
    };

    const closeSongFinder = () => {
      showSongFinder.value = false;
    };

    const toggleSongFinder = () => {
      if (showSongFinder.value) {
        closeSongFinder();
      } else {
        openSongFinder();
      }
    };

    const handleConfirm = () => {
      Player.instance().cleanup();
      router.push({ path: "/" });
    };

    const handleLoadStart = () => {
      showLoading.value = true;
    };

    const handleLoadEnd = () => {
      showLoading.value = false;
    };

    const closeLyricViewer = () => {
      showLyricViewer.value = false;
    };

    const closeTimeOverride = () => {
      showTimeOverride.value = false;
    };

    const toggleTimeOverride = () => {
      if (showTimeOverride.value) {
        showTimeOverride.value = false;
      } else if (Player.instance().getPlayingSong()) {
        songSelectorRef.value?.dismiss();
        showSongFinder.value = false;
        showLyricViewer.value = false;
        setJudgementVisible(false);
        showTimeOverride.value = true;
      }
    };

    const toggleLyricViewer = () => {
      if (showLyricViewer.value) {
        showLyricViewer.value = false;
      } else {
        songSelectorRef.value?.dismiss();
        showSongFinder.value = false;
        showTimeOverride.value = false;
        setJudgementVisible(false);
        showLyricViewer.value = true;
      }
    };

    const toggleJudgement = () => {
      if (showJudgement.value) {
        setJudgementVisible(false);
      } else {
        songSelectorRef.value?.dismiss();
        showSongFinder.value = false;
        showLyricViewer.value = false;
        showTimeOverride.value = false;
        setJudgementVisible(true);
      }
    };

    const triggerCueIndicator = () => {
      showCueIndicator.value = true;
      window.clearTimeout(cueIndicatorTimeout);

      cueIndicatorTimeout = window.setTimeout(() => {
        showCueIndicator.value = false;
        cueIndicatorTimeout = undefined;
      }, 1400);
    };

    const handleSongStopped = ({
      song,
      interrupted,
    }: {
      song: Song;
      interrupted: boolean;
    }) => {
      if (!interrupted) {
        showSongFinder.value = false;
        showLyricViewer.value = false;
        showTimeOverride.value = false;
        songSelectorRef.value?.dismiss();
        setJudgementVisible(false);
        currentScore.value = Player.instance().getScore();
        showScoreView.value = true;

        if (scoreTimeout) {
          clearTimeout(scoreTimeout);
        }

        scoreTimeout = setTimeout(() => {
          showScoreView.value = false;
        }, SCORE_TIMER);

      } else {
        showScoreView.value = false;
        if (scoreTimeout) {
          clearTimeout(scoreTimeout);
          scoreTimeout = null;
        }
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) {
        return;
      }
      const key = remoteKey(e);
      const target = e.target as HTMLElement | null;
      const isTextInput = Boolean(
        target?.closest(
          'input, textarea, select, [contenteditable="true"]',
        ),
      );
      const mediaKey = [
        "MediaPlayPause",
        "MediaPause",
        "MediaPlay",
      ].includes(key);

      if (
        !mediaKey &&
        (showExitDialog.value ||
          showSongNumpad.value ||
          showTranslationDialog.value ||
          isTextInput)
      ) {
        return;
      }

      if (key.toLowerCase() === "p" || mediaKey) {
        e.preventDefault();
        if (
          e.repeat ||
          e.ctrlKey ||
          e.altKey ||
          e.metaKey
        ) {
          return;
        }
        if (key === "MediaPause") {
          Player.instance().setPaused(true);
        } else if (key === "MediaPlay") {
          Player.instance().setPaused(false);
        } else {
          Player.instance().togglePause();
        }
      } else if (key === "Escape") {
        e.preventDefault();
        if (!e.repeat) {
          if (showTimeOverride.value) {
            closeTimeOverride();
          } else if (showLyricViewer.value) {
            closeLyricViewer();
          } else if (songSelectActive.value) {
            songSelectorRef.value?.dismiss();
          } else {
            openExitDialog();
          }
        }
      } else if (
        showTimeOverride.value &&
        (key === "ArrowLeft" || key === "ArrowRight")
      ) {
        e.preventDefault();
        Player.instance().seekBy(
          key === "ArrowLeft" ? -5 : 5,
        );
      } else if (e.key === "d" || e.key === "D") {
        if (
          e.repeat ||
          e.ctrlKey ||
          e.altKey ||
          e.metaKey
        ) {
          return;
        }

        e.preventDefault();
        toggleTimeOverride();
      } else if (e.key === "f" || e.key === "F") {
        if (
          e.repeat ||
          e.ctrlKey ||
          e.altKey ||
          e.metaKey
        ) {
          return;
        }

        e.preventDefault();
        toggleSongFinder();
      } else if (e.key === "x" || e.key === "X") {
        const currentSpeed = Player.instance()
          .getProcessor()
          ?.getSpeed();
        Player.instance()
          .getProcessor()
          ?.setSpeed(currentSpeed == 1 ? 3 : 1);
      } else if (e.key === "n" || e.key === "N") {
        Player.instance().nextSong(true);
      } else if (e.key === "l" || e.key === "L") {
        if (
          e.repeat ||
          e.ctrlKey ||
          e.altKey ||
          e.metaKey
        ) {
          return;
        }

        e.preventDefault();
        toggleLyricViewer();
      } else if (e.key === "j" || e.key === "J") {
        if (
          e.repeat ||
          e.ctrlKey ||
          e.altKey ||
          e.metaKey
        ) {
          return;
        }

        e.preventDefault();
        toggleJudgement();
      } else if (e.key === "s" || e.key === "S") {
        if (
          e.repeat ||
          e.ctrlKey ||
          e.altKey ||
          e.metaKey
        ) {
          return;
        }

        showJudgementCue.value = !showJudgementCue.value;
        globalEvent.emit("player_toggle_judgement_cue", {
          enabled: showJudgementCue.value,
        });
        triggerCueIndicator();
      } else if (e.key === "m" || e.key === "M") {
        if (
          e.repeat ||
          e.ctrlKey ||
          e.altKey ||
          e.metaKey
        ) {
          return;
        }

        Player.instance().toggleMute();
      }
    };

    onMounted(() => {
      globalEvent.on(
        "player_song_pause_changed",
        onPauseChanged,
      );
      globalEvent.on(
        "player_song_mute_changed",
        onMuteChanged,
      );
      globalEvent.on(
        "player_song_speed_changed",
        onSpeedChanged,
      );
      muted.value = Player.instance().isMuted();
      speed.value =
        Player.instance().getProcessor()?.getSpeed() ?? 1;
      globalEvent.on("player_song_played", resetPause);
      globalEvent.on("player_song_stopped", resetPause);
      if (
        Capacitor.isNativePlatform() &&
        Capacitor.getPlatform() === "android"
      ) {

        void App.addListener("backButton", () => {
          if (!alive) {
            return;
          }
          if (showExitDialog.value) {
            closeExitDialog();
          } else if (showTranslationDialog.value) {
            handleTranslationSelect(null);
          } else if (showSongNumpad.value) {
            songSelectorRef.value?.closeNumpad();
          } else if (songSelectActive.value) {
            songSelectorRef.value?.dismiss();
          } else if (showSongFinder.value) {
            closeSongFinder();
          } else if (showTimeOverride.value) {
            closeTimeOverride();
          } else if (showLyricViewer.value) {
            closeLyricViewer();
          } else {
            openExitDialog();
          }
        }).then((listener) => {
          if (alive) {
            androidBackListener = listener;
          } else {
            void listener.remove();
          }
        });

      }
      window.addEventListener(
        "keydown",
        refreshKeyboardHints,
        true,
      );
      window.addEventListener("keydown", handleKeyDown);
      globalEvent.on("player_load_start", handleLoadStart);
      globalEvent.on("player_load_end", handleLoadEnd);
      globalEvent.on(
        "player_song_stopped",
        handleSongStopped,
      );
      globalEvent.on(
        "player_translation_select",
        handleTranslationSelectRequest,
      );

      requestAnimationFrame(() => {
        if (!alive) {
          return;
        }

        void Player.instance()
          .setup()
          .then(() => {
            if (!alive) {
              return;
            }

            if (Player.instance().songs.length === 0) {
              sessionStorage.setItem("show-no-songs", "1");
              Player.instance().cleanup();
              void router.replace("/");
            }
          });
      });
    });

    onUnmounted(() => {
      globalEvent.off(
        "player_song_pause_changed",
        onPauseChanged,
      );
      globalEvent.off(
        "player_song_mute_changed",
        onMuteChanged,
      );
      globalEvent.off(
        "player_song_speed_changed",
        onSpeedChanged,
      );
      window.clearTimeout(cueIndicatorTimeout);
      globalEvent.off("player_song_played", resetPause);
      globalEvent.off("player_song_stopped", resetPause);
      alive = false;
      void androidBackListener?.remove();
      window.removeEventListener(
        "keydown",
        refreshKeyboardHints,
        true,
      );
      window.clearTimeout(hintsTimeout);
      window.removeEventListener("keydown", handleKeyDown);
      globalEvent.off("player_load_start", handleLoadStart);
      globalEvent.off("player_load_end", handleLoadEnd);
      globalEvent.off(
        "player_song_stopped",
        handleSongStopped,
      );
      globalEvent.off(
        "player_translation_select",
        handleTranslationSelectRequest,
      );
      handleTranslationSelect(null);
      if (scoreTimeout) {
        clearTimeout(scoreTimeout);
      }
      AudioManager.instance().stopAllMusic();
      Player.instance().cleanup();
    });

    return {
      paused,
      muted,
      speed,
      microphoneActive,
      showKeyboardHints,
      showLoading,
      showExitDialog,
      showSongFinder,
      showSongNumpad,
      songSelectActive,
      songSelectorRef,
      handleSongSelectActiveChange,
      showLyricViewer,
      showTimeOverride,
      showJudgementCue,
      showCueIndicator,
      showScoreView,
      currentScore,
      showTranslationDialog,
      translationPromptTitle,
      translationPromptLanguages,
      handleTranslationSelect,
      closeLyricViewer,
      closeTimeOverride,
      openExitDialog,
      closeExitDialog,
      closeSongFinder,
      handleConfirm,
    };
  },

};
</script>
