<template>
  <div class="player-background">
    <video
      ref="video"
      :src="source"
      autoplay
      loop
      playsinline
      muted
      preload="auto"
      @loadeddata="syncPlayback"
      @play="guardPausedVideo"
      @error="tryNextVideo"
    />
  </div>
</template>

<script setup lang="ts">
import {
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
let candidates: string[] = [defaultBg];
let candidateIndex = 0;
let generation = 0;
let alive = false;
const failedSources = new Set<string>();

function guardPausedVideo() {
  if (player.isPaused()) {
    video.value?.pause();
  }
}

function syncPlayback() {
  if (!alive || !video.value) {
    return;
  }
  video.value.muted = true;
  if (player.isPaused()) {
    video.value.pause();
  } else {

    video.value.play().catch((error) => {
      if (error.name !== "AbortError") {
        console.error("Background playback failed:", error);
      }
    });

  }
}

async function setSource(url: string, version: number) {
  if (!alive || generation !== version) {
    return;
  }
  if (source.value === url && !video.value?.error) {
    syncPlayback();
    return;
  }
  source.value = url;
  await nextTick();
  if (!alive || generation !== version) {
    return;
  }

  video.value?.load();
  syncPlayback();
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

  candidates = [
    ...new Set(
      [songURL, ...projectURLs, defaultBg].filter(
        (url): url is string =>
          !!url && !failedSources.has(url),
      ),
    ),
  ];

  candidateIndex = 0;
  await setSource(candidates[0] ?? defaultBg, version);
}

function tryNextVideo() {
  failedSources.add(source.value);
  console.error(
    "Failed to load background video:",
    source.value,
    video.value?.error,
  );
  const next = candidates[++candidateIndex];
  if (next) {
    setSource(next, generation);
  }
}

const onSongPlayed = () => {
  reloadBackground();
};

const onSongStopped = () => {
  // Keep the current background and its playback position between songs.
  // The next song can select a different video once it actually starts.
  generation++;
  syncPlayback();
};

const onPauseChanged = () => syncPlayback();

onMounted(() => {
  alive = true;
  globalEvent.on("player_song_played", onSongPlayed);
  globalEvent.on("player_song_stopped", onSongStopped);
  globalEvent.on(
    "player_song_pause_changed",
    onPauseChanged,
  );
  reloadBackground();
});

onBeforeUnmount(() => {
  alive = false;
  generation++;
  globalEvent.off("player_song_played", onSongPlayed);
  globalEvent.off("player_song_stopped", onSongStopped);
  globalEvent.off(
    "player_song_pause_changed",
    onPauseChanged,
  );
  video.value?.pause();
});
</script>
