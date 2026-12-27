<template>
  <aside
    class="player-time-override"
    role="region"
    :aria-label="t('player.seek.title')"
  >
    <div class="time-override-dialog">
      <div class="time-override-top">
        <span class="time-label">{{ t("player.time_override.label") }}</span>
        <span class="time-readout">
          {{ formatTime(currentTime) }} /
          {{ formatTime(duration) }}
        </span>
      </div>

      <div class="time-override-seek">
        <q-slider
          :model-value="currentTime"
          :min="0"
          :max="Math.max(0.01, duration)"
          :step="0.1"
          :disable="duration <= 0"
          color="primary"
          track-size="4px"
          thumb-size="12px"
          :aria-label="t('player.seek.bar_label')"
          @update:model-value="onSliderSeek"
        />
      </div>

      <div class="time-override-controls">
        <button
          type="button"
          class="seek-step-button"
          :class="{ 'is-active': activeKey === 'left' }"
          aria-label="Seek backward 5 seconds"
          @click="seekBy(-5, 'left')"
        >
          <KeyboardLabel
            icon="keyboard_arrow_left"
            label="-5s"
          />
        </button>

        <button
          type="button"
          class="seek-step-button"
          :class="{ 'is-active': activeKey === 'right' }"
          aria-label="Seek forward 5 seconds"
          @click="seekBy(5, 'right')"
        >
          <KeyboardLabel
            icon="keyboard_arrow_right"
            label="+5s"
          />
        </button>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import KeyboardLabel from "src/commons/KeyboardLabel.vue";
import { Player } from "src/cores/player/init";
import { remoteKey } from "src/cores/utils/remote_key";
import "./PlayerTimeOverride.scss";

defineEmits<{ close: [] }>();
const { t } = useI18n();
const player = Player.instance();

const currentTime = ref(0);
const duration = ref(0);
const activeKey = ref<"left" | "right" | null>(null);
let frameId: number | undefined;
let glowTimer: number | undefined;

function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;

  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function triggerGlow(side: "left" | "right") {
  activeKey.value = side;
  window.clearTimeout(glowTimer);
  glowTimer = window.setTimeout(() => {
    activeKey.value = null;
    glowTimer = undefined;
  }, 180);
}

function syncTime() {
  currentTime.value = player.getCurrentTime();
  duration.value = player.getDuration();
  frameId = requestAnimationFrame(syncTime);
}

function seekBy(delta: number, side: "left" | "right") {
  player.seekBy(delta);
  currentTime.value = player.getCurrentTime();
  triggerGlow(side);
}

function onSliderSeek(value: number | null) {
  if (typeof value === "number" && Number.isFinite(value)) {
    player.seek(value);
    currentTime.value = player.getCurrentTime();
  }
}

function onKeyDown(event: KeyboardEvent) {
  const key = remoteKey(event);

  if (key === "ArrowLeft") {
    triggerGlow("left");
  } else if (key === "ArrowRight") {
    triggerGlow("right");
  }
}

onMounted(() => {
  window.addEventListener("keydown", onKeyDown);
  syncTime();
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeyDown);
  window.clearTimeout(glowTimer);

  if (frameId !== undefined) {
    cancelAnimationFrame(frameId);
  }
});
</script>
