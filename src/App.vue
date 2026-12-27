<template>
  <WindowTitleBar />
  <router-view />
</template>

<script lang="ts">
import "./App.scss";
import WindowTitleBar from "src/commons/WindowTitleBar.vue";
import { DirectoryManager } from "src/cores/managers/directory_manager";
import { StatusBar } from "@capacitor/status-bar";
import { isPlatformPhone } from "./cores/utils/util_platform";
import { SplashScreen } from "@capacitor/splash-screen";
import { onMounted, onBeforeUnmount } from "vue";

export default {
  name: "App",

  components: {
    WindowTitleBar,
  },

  setup() {

    const handleFullscreenKey = (event: KeyboardEvent) => {
      if (event.key !== "F11") {
        return;
      }
      event.preventDefault();
      if (event.repeat) {
        return;
      }
      const action = document.fullscreenElement
        ? document.exitFullscreen?.()
        : document.documentElement.requestFullscreen?.();

      action?.catch(() => {});

    };

    onMounted(() =>
      window.addEventListener(
        "keydown",
        handleFullscreenKey,
        true,
      ),
    );

    onBeforeUnmount(() =>
      window.removeEventListener(
        "keydown",
        handleFullscreenKey,
        true,
      ),
    );

    async function init() {
      if (isPlatformPhone()) {
        await SplashScreen.hide();
        await StatusBar.hide();
      }
      await DirectoryManager.instance().createMissingFolders();
      await DirectoryManager.instance()
        .loadProjectAssets()
        .catch(console.error);
    }

    init();
  },

};
</script>
