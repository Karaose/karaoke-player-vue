<template>
  <Teleport
    to="#player-song-selection"
    :disabled="!isPlaying"
  >
    <div
      v-if="!isPlaying || hasInput"
      class="player-song-selector"
      :class="{
        'player-song-selector--compact': isPlaying,
      }"
      aria-live="polite"
    >
      <p class="label">{{ $t("player.select_song") }}:</p>
      <p class="number">{{ digits.join("") }}</p>
      <p
        v-if="title"
        class="title"
      >
        {{ title }}
      </p>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import "./PlayerSongSelector.scss";
import { computed, ref, onMounted, onUnmounted } from "vue";
import { Player } from "src/cores/player/init";
import globalEvent from "src/cores/global_events";
import type { Song } from "src/cores/player/obj/song";

const MAX_SONG_NUMBER_DIGITS = 10;

const props = withDefaults(
  defineProps<{ disabled?: boolean }>(),
  { disabled: false },
);
const player = Player.instance();
const digits = ref<string[]>(
  Array(MAX_SONG_NUMBER_DIGITS).fill("0"),
);
const hasInput = ref(false);
const isPlaying = ref(player.getPlayingSong() !== null);

const title = computed(() => {
  return (
    player
      .getSongByNumber(digits.value.join(""))
      ?.getTitle() ?? ""
  );
});

let inactivityTimeout: number | undefined;

const resetSelection = () => {
  window.clearTimeout(inactivityTimeout);
  inactivityTimeout = undefined;
  digits.value = Array(MAX_SONG_NUMBER_DIGITS).fill("0");
  hasInput.value = false;
};

const refreshInactivity = () => {
  window.clearTimeout(inactivityTimeout);
  if (isPlaying.value && hasInput.value) {
    inactivityTimeout = window.setTimeout(
      resetSelection,
      10000,
    );
  }
};

const handleKeyDown = (event: KeyboardEvent) => {
  const target = event.target as HTMLElement | null;
  if (
    props.disabled ||
    event.defaultPrevented ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey ||
    target?.closest(
      'input, textarea, select, [contenteditable="true"], [role="dialog"]',
    )
  ) {
    return;
  }

  refreshInactivity();

  if (/^[0-9]$/.test(event.key)) {
    hasInput.value = true;
    digits.value = [...digits.value.slice(1), event.key];
    refreshInactivity();
  } else if (event.key === "Backspace" && hasInput.value) {
    event.preventDefault();
    digits.value = ["0", ...digits.value.slice(0, -1)];

    if (digits.value.every((digit) => digit === "0")) {
      hasInput.value = false;
    }

    refreshInactivity();
  } else if (
    event.key === "Enter" &&
    hasInput.value &&
    !event.repeat
  ) {
    const number = digits.value.join("");

    if (
      !/^\d{1,10}$/.test(number) ||
      !player.getSongByNumber(number)
    ) {
      return;
    }

    event.preventDefault();
    // addSongByNumber already starts playback when adding to an idle queue.
    player.addSongByNumber(number);
    resetSelection();
  }
};

const onSongPlayed = (event: { song: Song | null }) => {
  isPlaying.value = event.song !== null;
  refreshInactivity();
};

const onSongStopped = () => {
  isPlaying.value = false;
  window.clearTimeout(inactivityTimeout);
  inactivityTimeout = undefined;
};

onMounted(() => {
  window.addEventListener("keydown", handleKeyDown);
  globalEvent.on("player_song_played", onSongPlayed);
  globalEvent.on("player_song_stopped", onSongStopped);
});

onUnmounted(() => {
  window.clearTimeout(inactivityTimeout);
  window.removeEventListener("keydown", handleKeyDown);
  globalEvent.off("player_song_played", onSongPlayed);
  globalEvent.off("player_song_stopped", onSongStopped);
});
</script>
