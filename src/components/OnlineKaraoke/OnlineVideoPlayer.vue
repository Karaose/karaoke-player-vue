<template>
  <section
    ref="container"
    class="online-video-player"
    tabindex="-1"
    :aria-label="title"
    @pointerdown="revealHints"
  >
    <video-player>
      <youtube-video
        ref="media"
        :source.prop="source"
        autoplay
        playsinline
        inert
        tabindex="-1"
        referrerpolicy="strict-origin-when-cross-origin"
        @error="handleError"
        @timeupdate="syncMediaState"
        @durationchange="syncMediaState"
        @loadedmetadata="syncMediaState"
        @play="syncMediaState"
        @pause="syncMediaState"
        @volumechange="syncMediaState"
      />
    </video-player>
    <div
      v-if="error"
      class="playback-error"
      role="alert"
    >
      <p>{{ error }}</p>
      <button
        type="button"
        class="back-button"
        @click="emit('close')"
      >
        {{ t("online_karaoke.back_to_results") }}
      </button>
    </div>
    <div
      class="playback-seek-bar"
      @pointerdown.stop
    >
      <div class="playback-seek-row">
        <button
          type="button"
          class="playback-toggle-button"
          :aria-label="t('online_karaoke.toggle_play')"
          @click="togglePlay"
        >
          <q-icon
            :name="isPaused ? 'play_arrow' : 'pause'"
            size="22px"
          />
        </button>
        <span class="playback-time">{{
          formatTime(displayedTime)
        }}</span>
        <input
          type="range"
          class="playback-seekbar"
          min="0"
          :max="duration > 0 ? duration : 0"
          step="1"
          :value="displayedTime"
          :disabled="duration <= 0"
          :style="{ '--seek-progress': seekProgress }"
          :aria-label="t('online_karaoke.seek')"
          @pointerdown="startSeek"
          @input="onSeekInput"
          @change="commitSeek"
          @pointerup="endSeek"
          @pointercancel="endSeek"
        />
        <span class="playback-time">{{
          formatTime(duration)
        }}</span>
        <div class="playback-volume-group">
          <button
            type="button"
            class="playback-toggle-button"
            :aria-label="t('online_karaoke.mute')"
            @click="toggleMute"
          >
            <q-icon
              :name="volumeIcon"
              size="20px"
            />
          </button>
          <input
            type="range"
            class="playback-volume-slider"
            min="0"
            max="1"
            step="0.05"
            :value="displayedVolume"
            :style="{ '--volume-progress': volumeProgress }"
            :aria-label="t('online_karaoke.volume')"
            @input="onVolumeInput"
          />
        </div>
        <button
          type="button"
          class="playback-create-button"
          :disabled="creatingKaraoke"
          @click="handleCreateKaraoke"
        >
          <q-spinner
            v-if="creatingKaraoke"
            size="16px"
          />
          <q-icon
            v-else
            name="auto_fix_high"
            size="18px"
          />
          <span>{{
            creatingKaraoke
              ? t("online_karaoke.creating_karaoke")
              : t("online_karaoke.create_karaoke")
          }}</span>
        </button>
      </div>
    </div>
    <q-dialog
      v-model="showCreateDialog"
      :persistent="creatingKaraoke || downloadingYtDlp"
      :no-esc-dismiss="creatingKaraoke || downloadingYtDlp"
      :no-backdrop-dismiss="creatingKaraoke || downloadingYtDlp"
    >
      <q-card class="create-karaoke-error-dialog">
        <q-card-section class="create-karaoke-error-heading">
          <q-spinner
            v-if="creatingKaraoke || downloadingYtDlp"
            size="20px"
            color="primary"
          />
          <q-icon
            v-else-if="createErrorMessage"
            name="error_outline"
            color="negative"
            size="22px"
          />
          <q-icon
            v-else
            name="check_circle_outline"
            color="primary"
            size="22px"
          />
          <h6>{{ createDialogTitle }}</h6>
        </q-card-section>

        <q-card-section class="create-karaoke-error-body">
          <ul
            v-if="createSteps.length"
            class="create-karaoke-steps"
          >
            <li
              v-for="item in createSteps"
              :key="item.id"
              :class="`is-${item.state}`"
            >
              <q-spinner
                v-if="item.state === 'active'"
                size="14px"
                color="primary"
              />
              <q-icon
                v-else-if="item.state === 'done'"
                name="check_circle"
                color="primary"
                size="16px"
              />
              <q-icon
                v-else-if="item.state === 'error'"
                name="error"
                color="negative"
                size="16px"
              />
              <q-icon
                v-else
                name="radio_button_unchecked"
                size="16px"
              />
              <span>{{ item.label }}</span>
            </li>
          </ul>

          <p
            v-if="createCurrentMessage && creatingKaraoke"
            class="create-karaoke-note"
          >
            {{ createCurrentMessage }}
          </p>
          <p
            v-else-if="createErrorMessage"
            class="create-karaoke-error-text"
          >
            {{ createErrorMessage }}
          </p>
          <p
            v-else-if="createDoneMessage"
            class="create-karaoke-done-text"
          >
            {{ createDoneMessage }}
          </p>
        </q-card-section>

        <q-card-actions
          v-if="!creatingKaraoke && !downloadingYtDlp"
          align="right"
        >
          <q-btn
            v-if="createErrorMessage && isYtDlpMissing"
            color="primary"
            text-color="black"
            no-caps
            :label="t('online_karaoke.download_ytdlp')"
            @click="handleDownloadYtDlp"
          />
          <q-btn
            v-if="ytDlpJustInstalled"
            color="primary"
            text-color="black"
            no-caps
            :label="t('online_karaoke.retry')"
            @click="handleCreateKaraoke"
          />
          <q-btn
            v-close-popup
            flat
            no-caps
            color="grey-4"
            :label="t('online_karaoke.close')"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
    <div
      class="playback-hints-panel"
      :class="{ 'is-open': hintsVisible }"
      :inert="!hintsVisible"
      :aria-hidden="!hintsVisible"
    >
      <div class="playback-hints-clip">
        <div class="playback-keyboard-hints">
          <KeyboardLabel
            key-label="Space"
            :label="t('online_karaoke.toggle_play')"
            @click="togglePlay"
          />
          <KeyboardLabel
            :icons="[
              'keyboard_arrow_left',
              'keyboard_arrow_right',
            ]"
            :label="t('online_karaoke.seek')"
          />
          <KeyboardLabel
            :icons="[
              'keyboard_arrow_up',
              'keyboard_arrow_down',
            ]"
            :label="t('online_karaoke.volume')"
          />
          <KeyboardLabel
            key-label="M"
            :label="t('online_karaoke.mute')"
            @click="toggleMute"
          />
          <KeyboardLabel
            icon="arrow_back"
            :label="t('online_karaoke.back_to_results')"
            @click="emit('close')"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import "@videojs/html/video/player";
import "@videojs/html/media/youtube-video";
import type { YouTubeVideoElement } from "@videojs/html/media/youtube-video";
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
} from "vue";
import { useI18n } from "vue-i18n";
import KeyboardLabel from "src/commons/KeyboardLabel.vue";
import { remoteKey } from "src/cores/utils/remote_key.js";
import {
  createKaraokeFromVideo,
  downloadLatestYtDlp,
  type CreateKaraokeStepId,
} from "src/cores/online_karaoke/create_karaoke";

const props = defineProps<{
  videoId: string;
  title: string;
  channel: string;
}>();
const emit = defineEmits<{ close: [] }>();
const { t } = useI18n();
const container = ref<HTMLElement>();
const media = ref<YouTubeVideoElement>();
const error = ref("");
const hintsVisible = ref(false);
const currentTime = ref(0);
const duration = ref(0);
const isPaused = ref(false);
const isSeeking = ref(false);
const seekValue = ref(0);
const volume = ref(1);
const isMuted = ref(false);
interface CreateStepRow {
  id: CreateKaraokeStepId;
  label: string;
  state: "pending" | "active" | "done" | "error";
}

const creatingKaraoke = ref(false);
const showCreateDialog = ref(false);
const createSteps = ref<CreateStepRow[]>([]);
const createCurrentMessage = ref("");
const createDoneMessage = ref("");
const createErrorMessage = ref("");
const downloadingYtDlp = ref(false);
const ytDlpJustInstalled = ref(false);
let hideHintsTimer: number | undefined;

const createDialogTitle = computed(() => {
  if (downloadingYtDlp.value) {
    return t("online_karaoke.downloading_ytdlp");
  }

  if (creatingKaraoke.value) {
    return t("online_karaoke.creating_karaoke");
  }

  if (createErrorMessage.value) {
    return t("online_karaoke.create_karaoke_failed");
  }

  return t("online_karaoke.create_karaoke_ready");
});

const isYtDlpMissing = computed(() => {
  const lower = createErrorMessage.value.toLowerCase();

  return (
    lower.includes("yt-dlp") ||
    lower.includes("yt_dlp")
  );
});

function initCreateSteps() {
  createSteps.value = [
    {
      id: "download",
      label: t("online_karaoke.step_download"),
      state: "active",
    },
    {
      id: "analyze",
      label: t("online_karaoke.step_analyze"),
      state: "pending",
    },
    {
      id: "package",
      label: t("online_karaoke.step_package"),
      state: "pending",
    },
  ];
}

function updateCreateStep(
  stepId: CreateKaraokeStepId,
  state: "active" | "done" | "error",
) {
  createSteps.value = createSteps.value.map((item) => {
    if (item.id === stepId) {
      return { ...item, state };
    }

    return item;
  });
}

async function handleDownloadYtDlp() {
  if (downloadingYtDlp.value) {
    return;
  }

  downloadingYtDlp.value = true;
  createErrorMessage.value = "";
  createDoneMessage.value = "";
  ytDlpJustInstalled.value = false;

  try {
    const installed = await downloadLatestYtDlp();
    createSteps.value = [];
    createDoneMessage.value = t(
      "online_karaoke.ytdlp_downloaded",
      { version: installed.version },
    );
    ytDlpJustInstalled.value = true;
  } catch (reason) {
    createErrorMessage.value =
      reason instanceof Error
        ? reason.message
        : String(reason);
  } finally {
    downloadingYtDlp.value = false;
  }
}

async function handleCreateKaraoke() {
  if (creatingKaraoke.value) {
    return;
  }

  creatingKaraoke.value = true;
  showCreateDialog.value = true;
  ytDlpJustInstalled.value = false;
  createCurrentMessage.value = "";
  createDoneMessage.value = "";
  createErrorMessage.value = "";
  initCreateSteps();

  try {
    const result = await createKaraokeFromVideo(
      {
        videoId: props.videoId,
        title: props.title,
        artist: props.channel,
      },
      (event) => {
        updateCreateStep(event.step, event.status);
        createCurrentMessage.value = event.message;
      },
    );

    createDoneMessage.value = t(
      "online_karaoke.create_karaoke_done",
      {
        file: result.fileName,
        judgements: result.judgementCount,
        moods: result.moodCount,
        bpm: result.bpm,
      },
    );
  } catch (reason) {
    const active = createSteps.value.find(
      (item) => item.state === "active",
    );

    if (active) {
      updateCreateStep(active.id, "error");
    }

    createErrorMessage.value =
      reason instanceof Error
        ? reason.message
        : String(reason);
  } finally {
    creatingKaraoke.value = false;
  }
}

const displayedTime = computed(() =>
  isSeeking.value ? seekValue.value : currentTime.value,
);

const displayedVolume = computed(() =>
  isMuted.value ? 0 : volume.value,
);

const volumeProgress = computed(() => {
  const ratio = Math.max(
    0,
    Math.min(1, displayedVolume.value),
  );

  return `${ratio * 100}%`;
});

const volumeIcon = computed(() => {
  if (isMuted.value || volume.value <= 0) {
    return "volume_off";
  }

  if (volume.value < 0.5) {
    return "volume_down";
  }

  return "volume_up";
});

const seekProgress = computed(() => {
  if (duration.value <= 0) {
    return "0%";
  }

  const ratio = Math.max(
    0,
    Math.min(1, displayedTime.value / duration.value),
  );

  return `${ratio * 100}%`;
});

const source = computed(() => ({
  src: `https://www.youtube.com/watch?v=${props.videoId}`,
  engine: {
    youtube: {
      referrerPolicy: "strict-origin-when-cross-origin",
      disablekb: 1,
      ...(/^https?:$/.test(window.location.protocol)
        ? { origin: window.location.origin }
        : {}),
    },
  },
}));

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return "0:00";
  }

  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;
  const paddedSeconds = String(remainingSeconds).padStart(
    2,
    "0",
  );

  if (hours > 0) {
    const paddedMinutes = String(minutes).padStart(2, "0");

    return `${hours}:${paddedMinutes}:${paddedSeconds}`;
  }

  return `${minutes}:${paddedSeconds}`;
}

function syncMediaState() {
  const video = media.value;

  if (!video) {
    return;
  }

  if (Number.isFinite(video.duration) && video.duration > 0) {
    duration.value = video.duration;
  }

  if (
    !isSeeking.value &&
    Number.isFinite(video.currentTime) &&
    video.currentTime >= 0
  ) {
    currentTime.value = video.currentTime;
  }

  isPaused.value = Boolean(video.paused);
  isMuted.value = Boolean(video.muted);

  if (Number.isFinite(video.volume)) {
    volume.value = Math.max(0, Math.min(1, video.volume));
  }
}

function startSeek() {
  isSeeking.value = true;
  seekValue.value = currentTime.value;
}

function onSeekInput(event: Event) {
  const target = event.target as HTMLInputElement | null;
  const nextValue = Number(target?.value ?? 0);

  if (Number.isFinite(nextValue)) {
    isSeeking.value = true;
    seekValue.value = nextValue;
  }
}

function commitSeek(event: Event) {
  const target = event.target as HTMLInputElement | null;
  const nextValue = Number(target?.value ?? seekValue.value);

  if (media.value && Number.isFinite(nextValue)) {
    const limit =
      duration.value > 0 ? duration.value : Infinity;
    const clamped = Math.max(0, Math.min(limit, nextValue));
    media.value.currentTime = clamped;
    currentTime.value = clamped;
    seekValue.value = clamped;
  }

  isSeeking.value = false;
}

function endSeek() {
  if (isSeeking.value) {
    if (media.value && Number.isFinite(seekValue.value)) {
      media.value.currentTime = seekValue.value;
      currentTime.value = seekValue.value;
    }

    isSeeking.value = false;
  }
}

function onVolumeInput(event: Event) {
  const target = event.target as HTMLInputElement | null;
  const nextVolume = Number(target?.value ?? volume.value);

  if (!Number.isFinite(nextVolume)) {
    return;
  }

  const clamped = Math.max(0, Math.min(1, nextVolume));
  volume.value = clamped;

  if (media.value) {
    media.value.volume = clamped;

    if (clamped > 0 && media.value.muted) {
      media.value.muted = false;
      isMuted.value = false;
    } else if (clamped === 0) {
      isMuted.value = true;
    }
  }
}

function handleError(event?: unknown) {
  console.error("Online video playback failed:", event);
  error.value = t("online_karaoke.play_failed");
}

function revealHints() {
  hintsVisible.value = true;
  window.clearTimeout(hideHintsTimer);

  if (isSeeking.value) {
    return;
  }

  hideHintsTimer = window.setTimeout(() => {
    hintsVisible.value = false;
  }, 3000);

}

function togglePlay() {
  revealHints();
  if (!media.value) {
    return;
  }
  if (media.value.paused) {
    void media.value.play().catch(handleError);
  } else {
    media.value.pause();
  }
}

function toggleMute() {
  revealHints();
  if (media.value) {
    media.value.muted = !media.value.muted;
    isMuted.value = Boolean(media.value.muted);
  }
}

function handlePlaybackKey(key: string, repeat = false) {
  revealHints();
  const video = media.value;
  if (!video) {
    return;
  }
  if (
    (key === " " ||
      key === "Space" ||
      key === "k" ||
      key === "K") &&
    !repeat
  ) {
    togglePlay();
  } else if ((key === "m" || key === "M") && !repeat) {
    toggleMute();
  } else if (key === "ArrowLeft" || key === "ArrowRight") {
    const limit = Number.isFinite(video.duration)
      ? video.duration
      : Infinity;
    const nextTime = Math.max(
      0,
      Math.min(
        limit,
        video.currentTime +
          (key === "ArrowRight" ? 10 : -10),
      ),
    );
    video.currentTime = nextTime;
    currentTime.value = nextTime;
  } else if (key === "ArrowUp" || key === "ArrowDown") {
    const nextVolume = Math.max(
      0,
      Math.min(
        1,
        video.volume + (key === "ArrowUp" ? 0.1 : -0.1),
      ),
    );
    video.volume = nextVolume;
    volume.value = nextVolume;

    if (nextVolume > 0 && video.muted) {
      video.muted = false;
      isMuted.value = false;
    }
  }
}

function onKeyDown(event: KeyboardEvent) {
  const key = remoteKey(event);
  // Keep native Tab and button activation intact while still revealing hints.
  if (
    key === "Tab" ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey ||
    (key === " " &&
      event.target instanceof HTMLElement &&
      event.target.closest("button"))
  ) {
    revealHints();
    return;
  }

  if (key === "Enter") {
    event.preventDefault();
    revealHints();
    if (!event.repeat) {
      const button =
        event.target instanceof HTMLElement
          ? event.target.closest("button")
          : null;
      if (button) {
        button.click();
      } else {
        togglePlay();
      }
    }
    return;
  }
  if (
    [
      " ",
      "Space",
      "k",
      "K",
      "m",
      "M",
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
    ].includes(key)
  ) {
    event.preventDefault();
  }
  handlePlaybackKey(key, event.repeat);
}

function keepVueFocus(event: FocusEvent) {
  if (
    media.value &&
    event.composedPath().includes(media.value)
  ) {
    container.value?.focus();
  }
}

onMounted(() => {
  container.value?.focus();
  window.addEventListener("keydown", onKeyDown, true);
  document.addEventListener("focusin", keepVueFocus, true);
});

onBeforeUnmount(() => {
  window.clearTimeout(hideHintsTimer);
  window.removeEventListener("keydown", onKeyDown, true);
  document.removeEventListener(
    "focusin",
    keepVueFocus,
    true,
  );
  media.value?.pause();
});
</script>
