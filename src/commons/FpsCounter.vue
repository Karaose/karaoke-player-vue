<template>
  <div
    v-if="visible"
    class="fps-counter"
  >
    {{ fps }} FPS
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { SettingsManager } from "src/cores/managers/settings_manager";
import globalEvent from "src/cores/global_events";

const visible = ref(
  SettingsManager.instance().getShowFps(),
);
const fps = ref(0);
let fpsFrame = 0;
let fpsLastTime = performance.now();
let fpsRafId = 0;

const startLoop = () => {
  if (fpsRafId !== 0) {
    return;
  }

  fpsFrame = 0;
  fpsLastTime = performance.now();
  fpsRafId = requestAnimationFrame(fpsLoop);
};

const stopLoop = () => {
  if (fpsRafId !== 0) {
    cancelAnimationFrame(fpsRafId);
    fpsRafId = 0;
  }
};

const fpsLoop = (time: number) => {
  fpsFrame++;

  if (time - fpsLastTime >= 1000) {
    fps.value = fpsFrame;
    fpsFrame = 0;
    fpsLastTime = time;
  }

  fpsRafId = requestAnimationFrame(fpsLoop);
};

const onShowFpsChanged = ({
  enabled,
}: {
  enabled: boolean;
}) => {
  visible.value = Boolean(enabled);

  if (visible.value) {
    startLoop();
  } else {
    stopLoop();
  }
};

onMounted(() => {
  visible.value = SettingsManager.instance().getShowFps();
  globalEvent.on(
    "player_show_fps_changed",
    onShowFpsChanged,
  );

  if (visible.value) {
    startLoop();
  }
});

onUnmounted(() => {
  globalEvent.off(
    "player_show_fps_changed",
    onShowFpsChanged,
  );
  stopLoop();
});
</script>

<style
  scoped
  lang="scss"
  src="./FpsCounter.scss"
></style>
