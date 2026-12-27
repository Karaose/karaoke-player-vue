<template>
  <div
    v-if="showDragStrip"
    class="window-titlebar-drag-strip"
    aria-hidden="true"
  ></div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useWindowFrame } from "src/cores/window/windowFrame";

const { frameState } = useWindowFrame();
const isDocumentFullscreen = ref(Boolean(document.fullscreenElement));

function syncDocumentFullscreen() {
  isDocumentFullscreen.value = Boolean(document.fullscreenElement);
}

onMounted(() => {
  document.addEventListener("fullscreenchange", syncDocumentFullscreen);
});

onBeforeUnmount(() => {
  document.removeEventListener("fullscreenchange", syncDocumentFullscreen);
});

const showDragStrip = computed(() => {
  if (
    !frameState.value.isElectron ||
    frameState.value.isFullScreen ||
    isDocumentFullscreen.value
  ) {
    return false;
  }

  return true;
});
</script>

<style lang="scss" src="./WindowTitleBar.scss"></style>
