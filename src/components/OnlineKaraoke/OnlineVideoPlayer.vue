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
let hideHintsTimer: number | undefined;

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

function handleError(event?: unknown) {
  console.error("Online video playback failed:", event);
  error.value = t("online_karaoke.play_failed");
}

function revealHints() {
  hintsVisible.value = true;
  window.clearTimeout(hideHintsTimer);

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
    video.currentTime = Math.max(
      0,
      Math.min(
        limit,
        video.currentTime +
          (key === "ArrowRight" ? 10 : -10),
      ),
    );
  } else if (key === "ArrowUp" || key === "ArrowDown") {
    video.volume = Math.max(
      0,
      Math.min(
        1,
        video.volume + (key === "ArrowUp" ? 0.1 : -0.1),
      ),
    );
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
