<template>
  <div
    v-if="!isPlaying || hasInput || showNumpad"
    class="player-song-selector"
    :class="{
      'player-song-selector--panel': isPlaying,
    }"
    aria-live="polite"
  >
    <p class="label">{{ $t("player.select_song") }}:</p>
    <div
      class="number"
      role="text"
      :aria-label="enteredDigits || '----------'"
    >
      <span
        v-for="(digit, index) in displayDigits"
        :key="index"
        class="digit-arrow"
        :class="{
          'is-active':
            firstActiveDigitIndex !== -1 &&
            index >= firstActiveDigitIndex,
        }"
      >
        <svg
          class="digit-arrow-bg"
          viewBox="0 0 64 72"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <polygon
            class="digit-arrow-shape"
            points="2,2 48,2 62,36 48,70 2,70 16,36"
          />
        </svg>
        <span class="digit-arrow-value">{{ digit }}</span>
      </span>
    </div>
    <p
      v-if="title"
      class="title"
    >
      {{ title }}
    </p>
    <PlayerSongNumpad
      v-if="showNumpad && isPlaying"
      :song-title="title"
      :embedded="true"
      @digit="appendDigit"
      @delete="deleteDigit"
      @confirm="handleNumpadConfirm"
      @cancel="closeNumpad"
    />
  </div>
  <PlayerSongNumpad
    v-if="showNumpad && !isPlaying"
    :song-title="title"
    :embedded="false"
    @digit="appendDigit"
    @delete="deleteDigit"
    @confirm="handleNumpadConfirm"
    @cancel="closeNumpad"
  />
</template>

<script setup lang="ts">
import "./PlayerSongSelector.scss";
import {
  computed,
  onMounted,
  onUnmounted,
  ref,
  watch,
} from "vue";
import { Player } from "src/cores/player/init";
import globalEvent from "src/cores/global_events";
import type { Song } from "src/cores/player/obj/song";
import { remoteKey } from "src/cores/utils/remote_key";
import PlayerSongNumpad from "./PlayerSongNumpad.vue";

const MAX_SONG_NUMBER_DIGITS = 10;
const ENTER_HOLD_MS = 450;
const DIGIT_COUNT_STEP_MS = 28;

const props = withDefaults(
  defineProps<{ disabled?: boolean }>(),
  { disabled: false },
);

const emit = defineEmits<{
  "numpad-change": [open: boolean];
  "active-change": [active: boolean];
}>();

const player = Player.instance();
const digits = ref<string[]>(
  Array(MAX_SONG_NUMBER_DIGITS).fill("-"),
);
const displayDigits = ref<string[]>(
  Array(MAX_SONG_NUMBER_DIGITS).fill("-"),
);
const hasInput = ref(false);
const isPlaying = ref(player.getPlayingSong() !== null);
const showNumpad = ref(false);

const isPanelActive = computed(() => {
  return (
    isPlaying.value && (hasInput.value || showNumpad.value)
  );
});

const firstActiveDigitIndex = computed(() => {
  return digits.value.findIndex((digit) => digit !== "-");
});

const enteredDigits = computed(() => {
  return digits.value
    .filter((digit) => digit !== "-")
    .join("");
});

const title = computed(() => {
  if (!enteredDigits.value) {
    return "";
  }

  return (
    player
      .getSongByNumber(enteredDigits.value)
      ?.getTitle() ?? ""
  );
});

let inactivityTimeout: number | undefined;
let digitCountInterval: number | undefined;
let enterHoldTimeout: number | undefined;
let enterHoldActive = false;
let enterHoldTriggered = false;

const stopDigitCountAnimation = () => {
  if (digitCountInterval !== undefined) {
    window.clearInterval(digitCountInterval);
    digitCountInterval = undefined;
  }
};

const clearEnterHold = () => {
  if (enterHoldTimeout !== undefined) {
    window.clearTimeout(enterHoldTimeout);
    enterHoldTimeout = undefined;
  }

  enterHoldActive = false;
  enterHoldTriggered = false;
};

const resetSelection = () => {
  window.clearTimeout(inactivityTimeout);
  inactivityTimeout = undefined;
  stopDigitCountAnimation();
  digits.value = Array(MAX_SONG_NUMBER_DIGITS).fill("-");
  displayDigits.value = Array(MAX_SONG_NUMBER_DIGITS).fill(
    "-",
  );
  hasInput.value = false;
};

const refreshInactivity = () => {
  window.clearTimeout(inactivityTimeout);

  if (
    isPlaying.value &&
    hasInput.value &&
    !showNumpad.value
  ) {
    inactivityTimeout = window.setTimeout(
      resetSelection,
      10000,
    );
  }
};

const appendDigit = (digitChar: string) => {
  if (!/^[0-9]$/.test(digitChar)) {
    return;
  }

  stopDigitCountAnimation();
  hasInput.value = true;

  const nextDigits = [...digits.value.slice(1), digitChar];
  digits.value = nextDigits;

  const targetDigit = Number(digitChar);
  const settledPrefix = nextDigits.slice(0, -1);

  displayDigits.value = [...settledPrefix, "0"];

  if (targetDigit > 0) {
    let current = 0;

    digitCountInterval = window.setInterval(() => {
      current += 1;
      displayDigits.value = [
        ...settledPrefix,
        String(current),
      ];

      if (current >= targetDigit) {
        stopDigitCountAnimation();
      }
    }, DIGIT_COUNT_STEP_MS);
  }

  refreshInactivity();
};

const deleteDigit = () => {
  if (!hasInput.value) {
    return;
  }

  stopDigitCountAnimation();

  const nextDigits = ["-", ...digits.value.slice(0, -1)];
  digits.value = nextDigits;
  displayDigits.value = [...nextDigits];

  if (nextDigits.every((digit) => digit === "-")) {
    hasInput.value = false;
  }

  refreshInactivity();
};

const submitSongNumber = (): boolean => {
  if (!hasInput.value) {
    return false;
  }

  const number = enteredDigits.value;

  if (
    !/^\d{1,10}$/.test(number) ||
    !player.getSongByNumber(number)
  ) {
    return false;
  }

  // addSongByNumber already starts playback when adding to an idle queue.
  player.addSongByNumber(number);
  resetSelection();
  return true;
};

const openNumpad = () => {
  clearEnterHold();

  if (props.disabled || showNumpad.value) {
    return;
  }

  window.clearTimeout(inactivityTimeout);
  inactivityTimeout = undefined;
  showNumpad.value = true;
  emit("numpad-change", true);
};

const closeNumpad = () => {
  clearEnterHold();

  if (!showNumpad.value) {
    return;
  }

  showNumpad.value = false;
  emit("numpad-change", false);
  refreshInactivity();
};

const dismiss = () => {
  closeNumpad();

  if (isPlaying.value && hasInput.value) {
    resetSelection();
  }
};

const handleNumpadConfirm = () => {
  if (submitSongNumber()) {
    closeNumpad();
  }
};

const handleKeyDown = (event: KeyboardEvent) => {
  const target = event.target as HTMLElement | null;

  if (
    props.disabled ||
    showNumpad.value ||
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

  const key = remoteKey(event);

  refreshInactivity();

  if (/^[0-9]$/.test(event.key)) {
    appendDigit(event.key);
  } else if (key === "Backspace" && hasInput.value) {
    event.preventDefault();
    deleteDigit();
  } else if (key === "Enter") {
    event.preventDefault();

    if (event.repeat || enterHoldActive) {
      return;
    }

    enterHoldActive = true;
    enterHoldTriggered = false;

    enterHoldTimeout = window.setTimeout(() => {
      enterHoldTimeout = undefined;
      enterHoldTriggered = true;
      openNumpad();
    }, ENTER_HOLD_MS);
  }
};

const handleKeyUp = (event: KeyboardEvent) => {
  if (!enterHoldActive) {
    return;
  }

  const key = remoteKey(event);

  if (key !== "Enter") {
    return;
  }

  event.preventDefault();

  const wasHoldTriggered = enterHoldTriggered;
  clearEnterHold();

  if (!wasHoldTriggered && !props.disabled) {
    submitSongNumber();
  }
};

const handleWindowBlur = () => {
  clearEnterHold();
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

watch(isPanelActive, (active) => {
  emit("active-change", active);
});

watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) {
      clearEnterHold();
      closeNumpad();
    }
  },
);

defineExpose({
  closeNumpad,
  dismiss,
});

onMounted(() => {
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", handleWindowBlur);
  globalEvent.on("player_song_played", onSongPlayed);
  globalEvent.on("player_song_stopped", onSongStopped);
});

onUnmounted(() => {
  window.clearTimeout(inactivityTimeout);
  stopDigitCountAnimation();
  clearEnterHold();
  window.removeEventListener("keydown", handleKeyDown);
  window.removeEventListener("keyup", handleKeyUp);
  window.removeEventListener("blur", handleWindowBlur);
  globalEvent.off("player_song_played", onSongPlayed);
  globalEvent.off("player_song_stopped", onSongStopped);
});
</script>
