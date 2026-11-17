<template>
  <div class="fps-counter">
    {{ fps }} FPS
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";

const fps = ref(0);
let fpsFrame = 0;
let fpsLastTime = performance.now();
let fpsRafId = 0;

const fpsLoop = (time: number) => {
  fpsFrame++;

  if (time - fpsLastTime >= 1000) {
    fps.value = fpsFrame;
    fpsFrame = 0;
    fpsLastTime = time;
  }

  fpsRafId = requestAnimationFrame(fpsLoop);
};

onMounted(() => {
  fpsRafId = requestAnimationFrame(fpsLoop);
});

onUnmounted(() => {
  cancelAnimationFrame(fpsRafId);
});
</script>

<style
  scoped
  lang="scss"
  src="./FpsCounter.scss"
></style>
