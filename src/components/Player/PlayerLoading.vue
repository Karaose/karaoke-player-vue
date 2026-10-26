<template>
  <div class="player-loading">
    <section
      class="player-loading-progress"
      :aria-label="$t('player.loading')"
    >
      <div
        class="player-loading-heading"
        aria-live="polite"
      >
        <span class="song-name">{{
          progress.songName || $t("player.loading")
        }}</span>
        <span class="queued-count">{{
          $t("player.loading_queue", {
            count: progress.queuedSongs,
          })
        }}</span>
      </div>
      <div
        class="player-loading-track"
        role="progressbar"
        :aria-label="$t('player.loading')"
        :aria-valuenow="progress.percentage"
        :aria-valuemin="0"
        :aria-valuemax="100"
      >
        <div
          class="player-loading-fill"
          :style="{ width: `${progress.percentage}%` }"
        ></div>
      </div>
      <p class="player-loading-percentage">
        {{ progress.percentage }}%
      </p>
      <p
        v-if="progress.preparingAudio"
        class="player-loading-status"
      >
        {{ $t("player.preparing_audio") }}
      </p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import globalEvent from "src/cores/global_events";
import { Player } from "src/cores/player/init";

const player = Player.instance();
const progress = ref(player.getLoadingProgress());

function onProgress(
  update: ReturnType<Player["getLoadingProgress"]>,
) {
  progress.value = update;
}

onMounted(() => {
  globalEvent.on("player_load_update", onProgress);
  progress.value = player.getLoadingProgress();
});

onUnmounted(() => {
  globalEvent.off("player_load_update", onProgress);
});
</script>

<style lang="scss" src="./PlayerLoading.scss"></style>
