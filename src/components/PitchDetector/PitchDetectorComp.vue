<template>
  <main class="pitch-detector-comp">
    <h1>{{ t("pitch_detector.title") }}</h1>

    <div
      class="controls"
      role="group"
      :aria-label="t('pitch_detector.remote.controls')"
    >
      <button
        ref="actionButton"
        type="button"
        class="detector-action"
        :aria-disabled="isStarting"
        :aria-busy="isStarting"
        @click="toggleDetection"
      >
        <q-icon
          :name="isListening ? 'stop' : 'mic'"
          size="28px"
        />
        {{
          t(
            isStarting
              ? "pitch_detector.buttons.starting"
              : isListening
                ? "pitch_detector.buttons.stop"
                : "pitch_detector.buttons.start",
          )
        }}
      </button>
      <button
        ref="backButton"
        type="button"
        class="btn-back"
        @click="handleBack"
      >
        <q-icon
          name="arrow_back"
          size="24px"
        />
        {{ t("pitch_detector.buttons.back") }}
      </button>
    </div>

    <div
      v-if="errorMessage"
      class="error"
      role="alert"
    >
      {{ errorMessage }}
    </div>

    <div
      v-if="isListening || lastNote"
      class="display"
    >
      <div class="pitch-info">
        <p v-if="currentNote">
          {{ t("pitch_detector.display.current_note") }}
          <strong>{{ currentNote.noteText }}</strong> ({{
            currentNote.pitchRounded
          }}
          Hz)
          <span
            v-if="currentNote.detuneAmount !== 0"
            :class="detuneClass"
          >
            {{ Math.abs(currentNote.detuneAmount) }} cents
            {{
              t(
                `pitch_detector.detune.${currentNote.detuneAmount > 0 ? "sharp" : "flat"}`,
              )
            }}
          </span>
        </p>
        <p v-else>
          {{ t("pitch_detector.display.no_note") }}
        </p>
        <p v-if="lastNote">
          {{ t("pitch_detector.display.last_note") }}
          <strong>{{ lastNote.noteText }}</strong> ({{
            lastNote.pitchRounded
          }}
          Hz)
        </p>
      </div>

      <div class="note-display">
        <div class="note">
          {{
            currentNote
              ? currentNote.noteText
              : t("pitch_detector.display.na")
          }}
          <div class="octave">
            {{ t("pitch_detector.display.octave") }}
            {{
              currentNote
                ? Math.floor(currentNote.noteNumber / 12)
                : t("pitch_detector.display.na")
            }}
          </div>
        </div>
      </div>

      <div
        class="volume-meter"
        role="meter"
        :aria-label="t('pitch_detector.display.volume')"
        :aria-valuenow="Math.round(volumePercent)"
        :aria-valuemin="0"
        :aria-valuemax="100"
      >
        <div
          class="meter-bar"
          :style="{ width: volumePercent + '%' }"
        ></div>
        <span
          >{{ t("pitch_detector.display.volume") }}
          {{ volumePercent.toFixed(0) }}%</span
        >
      </div>
    </div>

    <div
      v-else
      class="instructions"
    >
      <q-icon
        name="settings_voice"
        size="64px"
      />
      <p>{{ t("pitch_detector.instructions.start") }}</p>
      <p>
        {{ t("pitch_detector.instructions.permission") }}
      </p>
    </div>

    <footer class="remote-hints">
      <KeyboardLabel
        :icons="[
          'keyboard_arrow_left',
          'keyboard_arrow_right',
          'keyboard_arrow_up',
          'keyboard_arrow_down',
        ]"
        :label="t('pitch_detector.remote.navigate')"
      />
      <KeyboardLabel
        key-label="OK"
        :label="t('pitch_detector.remote.select')"
      />
      <KeyboardLabel
        icon="arrow_back"
        :label="t('pitch_detector.buttons.back')"
      />
    </footer>
  </main>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  onBeforeUnmount,
  ref,
} from "vue";
import { useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { PitchDetectorCore } from "src/cores/pitch_detector/init";
import KeyboardLabel from "src/commons/KeyboardLabel.vue";

interface DetectedPitch {
  noteText: string;
  noteNumber: number;
  pitchRounded: number;
  detuneAmount: number;
}

const { t } = useI18n();
const router = useRouter();
const actionButton = ref<HTMLButtonElement>();
const backButton = ref<HTMLButtonElement>();
const isListening = ref(false);
const isStarting = ref(false);
const currentNote = ref<DetectedPitch | null>(null);
const lastNote = ref<DetectedPitch | null>(null);
const volumePercent = ref(0);
const errorMessage = ref("");
let pitchDetector: PitchDetectorCore | undefined;
let startAttempt = 0;
let leaving = false;

const detuneClass = computed(() => {
  return currentNote.value &&
    currentNote.value.detuneAmount > 0
    ? "sharp"
    : "flat";
});

async function startDetection() {
  if (isStarting.value || isListening.value || leaving) {
    return;
  }

  const attempt = ++startAttempt;
  errorMessage.value = "";
  isStarting.value = true;

  const detector = new PitchDetectorCore(
    (
      current: DetectedPitch | null,
      last: DetectedPitch | null,
      volume: number,
    ) => {
      if (attempt === startAttempt && !leaving) {
        currentNote.value = current;
        lastNote.value = last;
        volumePercent.value = Math.max(
          0,
          Math.min(100, volume),
        );
      }
    },
  );

  pitchDetector = detector;

  try {
    await detector.startDetection();

    if (attempt !== startAttempt || leaving) {
      detector.stopDetection();
      return;
    }

    isListening.value = true;
  } catch {
    detector.stopDetection();

    if (attempt === startAttempt && !leaving) {
      pitchDetector = undefined;
      errorMessage.value = t(
        "pitch_detector.errors.microphone_access",
      );
    }
  } finally {
    if (attempt === startAttempt && !leaving) {
      isStarting.value = false;
    }
  }
}

function stopDetection() {
  startAttempt++;
  pitchDetector?.stopDetection();
  pitchDetector = undefined;
  isListening.value = false;
  isStarting.value = false;
  currentNote.value = null;
  lastNote.value = null;
  volumePercent.value = 0;
}

function toggleDetection() {
  if (isStarting.value) {
    return;
  }

  if (isListening.value) {
    stopDetection();
  } else {
    void startDetection();
  }
}

function handleBack() {
  if (leaving) {
    return;
  }

  leaving = true;
  stopDetection();
  void router.push("/");
}

function handleRemote(event: KeyboardEvent) {
  if (
    leaving ||
    (event.target as HTMLElement | null)?.closest(
      "input, textarea, select, [contenteditable]",
    )
  ) {
    return;
  }

  const code = event.keyCode;
  const isBack =
    [
      "Escape",
      "Backspace",
      "BrowserBack",
      "GoBack",
    ].includes(event.key) || [10009, 461, 4].includes(code);

  if (isBack) {
    event.preventDefault();
    event.stopImmediatePropagation();
    handleBack();
    return;
  }

  const previous =
    ["ArrowLeft", "ArrowUp"].includes(event.key) ||
    [37, 38].includes(code);
  const next =
    ["ArrowRight", "ArrowDown"].includes(event.key) ||
    [39, 40].includes(code);

  const buttons = [
    actionButton.value,
    backButton.value,
  ].filter((button): button is HTMLButtonElement => {
    return !!button;
  });

  if (previous || next) {
    event.preventDefault();
    event.stopImmediatePropagation();

    const index = buttons.findIndex((button) => {
      return button === document.activeElement;
    });

    const target =
      index < 0
        ? 0
        : (index + (next ? 1 : -1) + buttons.length) %
          buttons.length;
    buttons[target]?.focus();
    return;
  }

  if (
    ["Enter", "Accept", "Select", "OK", " "].includes(
      event.key,
    ) ||
    [13, 23, 32, 66].includes(code)
  ) {
    event.preventDefault();
    event.stopImmediatePropagation();

    if (!event.repeat) {

      const focused =
        buttons.find((button) => {
          return button === document.activeElement;
        }) ?? actionButton.value;

      focused?.focus();
      focused?.click();
    }
  }
}

onMounted(async () => {
  window.addEventListener("keydown", handleRemote, true);
  await nextTick();
  actionButton.value?.focus();
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleRemote, true);
  leaving = true;
  stopDetection();
});
</script>

<style lang="scss" src="./PitchDetectorComp.scss"></style>
