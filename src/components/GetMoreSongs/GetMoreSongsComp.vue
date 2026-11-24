<template>
  <main class="get-more-songs">
    <header>
      <div class="get-more-songs-heading">
        <q-icon
          name="download"
          size="30px"
          class="download-icon"
        />
        <h1>{{ t("get_more_songs.title") }}</h1>
      </div>
      <button
        type="button"
        class="back-button"
        @click="goBack"
      >
        <q-icon name="arrow_back" />
        {{ t("get_more_songs.menu") }}
      </button>
    </header>

    <section class="get-more-songs-content">
      <div class="get-more-songs-empty">
        <q-icon
          name="library_music"
          size="56px"
        />
        <h2>{{ t("get_more_songs.empty_title") }}</h2>
        <p>{{ t("get_more_songs.empty_description") }}</p>
      </div>
    </section>

    <footer class="get-more-songs-hints">
      <KeyboardLabel
        icon="arrow_back"
        :label="t('get_more_songs.menu')"
        @click="goBack"
      />
    </footer>
  </main>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { App } from "@capacitor/app";
import {
  Capacitor,
  type PluginListenerHandle,
} from "@capacitor/core";
import KeyboardLabel from "src/commons/KeyboardLabel.vue";
import { remoteKey } from "src/cores/utils/remote_key";

const { t } = useI18n();
const router = useRouter();
let alive = true;
let androidBackListener: PluginListenerHandle | undefined;

function goBack() {
  void router.push("/");
}

function handleKeyDown(event: KeyboardEvent) {
  const key = remoteKey(event);

  if (key === "Escape" || key === "Backspace") {
    event.preventDefault();
    event.stopImmediatePropagation();

    if (!event.repeat) {
      goBack();
    }
  }
}

onMounted(() => {
  window.addEventListener("keydown", handleKeyDown, true);

  if (
    Capacitor.isNativePlatform() &&
    Capacitor.getPlatform() === "android"
  ) {
    void App.addListener("backButton", () => {
      if (alive) {
        goBack();
      }
    }).then((listener) => {
      if (alive) {
        androidBackListener = listener;
      } else {
        void listener.remove();
      }
    });
  }
});

onBeforeUnmount(() => {
  alive = false;
  void androidBackListener?.remove();
  window.removeEventListener(
    "keydown",
    handleKeyDown,
    true,
  );
});
</script>

<style
  scoped
  lang="scss"
  src="./GetMoreSongsComp.scss"
></style>
