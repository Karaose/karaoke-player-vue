<template>
  <div class="player-background">
    <img
      v-if="isImage"
      :src="source"
      alt=""
      aria-hidden="true"
      @error="tryNextMedia"
    />
    <video
      v-else
      ref="video"
      :src="source"
      autoplay
      loop
      playsinline
      muted
      preload="auto"
      @loadeddata="syncPlayback"
      @play="guardPausedVideo"
      @error="tryNextMedia"
    />
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  onBeforeUnmount,
  ref,
} from "vue";
import defaultBg from "../../assets/bg.mp4";
import "./PlayerBackground.scss";
import { Player } from "src/cores/player/init";
import globalEvent from "src/cores/global_events";

const video = ref<HTMLVideoElement>();
const source = ref(defaultBg);
const player = Player.instance();
const isImage = computed(() => {
  const cleanUrl = source.value.split(/[?#]/)[0] ?? "";

  return /\.(png|jpe?g|gif|webp|bmp|avif|svg)$/i.test(
    cleanUrl,
  );
});
let candidates: string[] = [defaultBg];
let candidateIndex = 0;
let generation = 0;
let alive = false;
let isSongBackgroundActive = false;
const failedSources = new Set<string>();

function disposeVideoElement() {
  if (!video.value) {
    return;
  }

  video.value.pause();
  video.value.currentTime = 0;
}

function shouldPauseBackground(): boolean {
  return (
    player.isPaused() ||
    (isSongBackgroundActive && player.isInPreRoll())
  );
}

function guardPausedVideo() {
  if (shouldPauseBackground()) {
    video.value?.pause();
  }
}

function syncPlaybackRate(speed?: number) {
  if (!alive || isImage.value || !video.value) {
    return;
  }

  const rawRate =
    speed ?? player.getProcessor()?.getSpeed() ?? 1;
  const nextRate =
    Number.isFinite(rawRate) && rawRate > 0 ? rawRate : 1;

  if (video.value.playbackRate !== nextRate) {
    video.value.playbackRate = nextRate;
  }
}

function syncPlayback() {
  if (!alive || isImage.value || !video.value) {
    return;
  }
  video.value.muted = true;
  syncPlaybackRate();
  if (shouldPauseBackground()) {
    video.value.pause();
  } else {

    video.value.play().catch((error) => {
      if (error.name !== "AbortError") {
        console.error("Background playback failed:", error);
      }
    });

  }
}

async function setSource(
  url: string,
  version: number,
  forceReset = false,
) {
  if (!alive || generation !== version) {
    return;
  }

  if (
    !forceReset &&
    source.value === url &&
    (isImage.value || !video.value?.error)
  ) {
    syncPlayback();
    return;
  }

  disposeVideoElement();
  source.value = url;
  await nextTick();

  if (!alive || generation !== version) {
    return;
  }

  if (!isImage.value && video.value) {
    video.value.currentTime = 0;
    video.value.load();
    syncPlayback();
  }
}

async function reloadBackground(songBackground = true) {
  const version = ++generation;

  const [songURL, projectURLs] = await Promise.all([
    songBackground
      ? player.getCurrentVideoBackground()
      : Promise.resolve(null),
    player.getBackgroundsItems(),
  ]).catch((error) => {
    console.error(
      "Failed to find background video:",
      error,
    );

    return [null, []] as const;
  });

  if (!alive || generation !== version) {
    return;
  }

  const nextCandidates = [
    ...new Set(
      [songURL, ...projectURLs, defaultBg].filter(
        (url): url is string =>
          !!url && !failedSources.has(url),
      ),
    ),
  ];
  const nextUrl = nextCandidates[0] ?? defaultBg;
  const nextIsSongBg = Boolean(songURL && nextUrl === songURL);
  const shouldForceReset =
    isSongBackgroundActive || nextIsSongBg;

  candidates = nextCandidates;
  candidateIndex = 0;
  isSongBackgroundActive = nextIsSongBg;
  await setSource(nextUrl, version, shouldForceReset);
}

function tryNextMedia() {
  failedSources.add(source.value);
  console.error(
    "Failed to load background media:",
    source.value,
    isImage.value ? "image load error" : video.value?.error,
  );
  const next = candidates[++candidateIndex];
  if (next) {
    setSource(next, generation);
  }
}

const onSongPlayed = () => {
  reloadBackground();
};

const onSongAudioStarted = () => {
  if (
    !alive ||
    !isSongBackgroundActive ||
    isImage.value ||
    !video.value
  ) {
    return;
  }

  try {
    video.value.currentTime = 0;
  } catch {
    // Ignore seek errors before metadata is loaded.
  }

  syncPlayback();
};

const onSongStopped = () => {
  if (isSongBackgroundActive) {
    disposeVideoElement();
    void reloadBackground(false);
  } else {
    syncPlayback();
  }
};

const onPauseChanged = () => syncPlayback();

const onSpeedChanged = ({ speed }: { speed: number }) => {
  syncPlaybackRate(speed);
};

const onSongSeeked = ({ time }: { time: number }) => {
  if (
    !alive ||
    !isSongBackgroundActive ||
    isImage.value ||
    !video.value
  ) {
    return;
  }

  const el = video.value;
  const duration =
    Number.isFinite(el.duration) && el.duration > 0
      ? el.duration
      : 0;
  const target =
    duration > 0
      ? el.loop
        ? time % duration
        : Math.min(duration, time)
      : Math.max(0, time);

  const clamped = Math.max(0, target);

  if (Math.abs(el.currentTime - clamped) > 0.15) {
    try {
      el.currentTime = clamped;
    } catch {
      // Ignore seek errors before metadata is loaded.
    }
  }

  syncPlayback();
};

onMounted(() => {
  alive = true;
  globalEvent.on("player_song_played", onSongPlayed);
  globalEvent.on(
    "player_song_audio_started",
    onSongAudioStarted,
  );
  globalEvent.on("player_song_stopped", onSongStopped);
  globalEvent.on(
    "player_song_pause_changed",
    onPauseChanged,
  );
  globalEvent.on(
    "player_song_speed_changed",
    onSpeedChanged,
  );
  globalEvent.on("player_song_seeked", onSongSeeked);
  reloadBackground();
});

onBeforeUnmount(() => {
  alive = false;
  generation++;
  globalEvent.off("player_song_played", onSongPlayed);
  globalEvent.off(
    "player_song_audio_started",
    onSongAudioStarted,
  );
  globalEvent.off("player_song_stopped", onSongStopped);
  globalEvent.off(
    "player_song_pause_changed",
    onPauseChanged,
  );
  globalEvent.off(
    "player_song_speed_changed",
    onSpeedChanged,
  );
  globalEvent.off("player_song_seeked", onSongSeeked);
  disposeVideoElement();
  if (video.value) {
    video.value.removeAttribute("src");
    video.value.load();
  }
});
</script>
