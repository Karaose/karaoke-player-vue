<template>
  <div class="settings-general">
    <div class="setting-row">
      <label class="label">{{
        t("settings.general.judgement_visual")
      }}</label>
      <SettingsSelect
        v-model="judgementVisual"
        :options="visualOptions"
        emit-value
        map-options
        outlined
        dense
        dark
        class="visual-choice"
        :aria-label="t('settings.general.judgement_visual')"
        @update:model-value="updateJudgementVisual"
      />
    </div>
    <p class="setting-hint">
      {{ t("settings.general.judgement_visual_hint") }}
    </p>
    <div class="setting-row">
      <label class="label">{{
        t("settings.general.hide_empty_queue")
      }}</label>
      <SettingsOnOff
        v-model="hideEmptyQueue"
        :label="t('settings.general.hide_empty_queue')"
        @update:model-value="updateHideEmptyQueue"
      />
    </div>
    <p class="setting-hint">
      {{ t("settings.general.hide_empty_queue_hint") }}
    </p>
    <div class="setting-row">
      <label class="label">{{
        t("settings.general.show_fps")
      }}</label>
      <SettingsOnOff
        v-model="showFps"
        :label="t('settings.general.show_fps')"
        @update:model-value="updateShowFps"
      />
    </div>
    <p class="setting-hint">
      {{ t("settings.general.show_fps_hint") }}
    </p>
    <div class="setting-row">
      <label class="label">{{
        t("settings.general.song_title_delay")
      }}</label>
      <SettingsNumber
        v-model="songTitleDelay"
        :label="t('settings.general.song_title_delay')"
        :min="0"
        :max="15"
        suffix="s"
        @update:model-value="updateSongTitleDelay"
      />
    </div>
    <p class="setting-hint">
      {{ t("settings.general.song_title_delay_hint") }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import {
  SettingsManager,
  type JudgementVisual,
} from "src/cores/managers/settings_manager";
import globalEvent from "src/cores/global_events";
import SettingsSelect from "./SettingsSelect.vue";
import SettingsOnOff from "./SettingsOnOff.vue";
import SettingsNumber from "./SettingsNumber.vue";

const { t } = useI18n();
const settings = SettingsManager.instance();
const judgementVisual = ref<JudgementVisual>(
  settings.getJudgementVisual(),
);
const hideEmptyQueue = ref<boolean>(
  settings.getHideEmptyQueue(),
);
const showFps = ref<boolean>(settings.getShowFps());
const songTitleDelay = ref<number>(
  settings.getSongTitleDelay(),
);

const visualOptions = computed(() => {
  return [
    {
      label: t("settings.general.judgement_visual_1"),
      value: "visual1" as JudgementVisual,
    },
    {
      label: t("settings.general.judgement_visual_2"),
      value: "visual2" as JudgementVisual,
    },
    {
      label: t("settings.general.judgement_visual_3"),
      value: "visual3" as JudgementVisual,
    },
  ];
});

function updateJudgementVisual(value: JudgementVisual) {
  settings.setJudgementVisual(value);
}

function updateHideEmptyQueue(value: boolean) {
  settings.setHideEmptyQueue(value);
  globalEvent.emit("player_hide_empty_queue_changed", {
    enabled: Boolean(value),
  });
}

function updateShowFps(value: boolean) {
  settings.setShowFps(value);
  globalEvent.emit("player_show_fps_changed", {
    enabled: Boolean(value),
  });
}

function updateSongTitleDelay(value: number) {
  settings.setSongTitleDelay(value);
}
</script>

<style
  scoped
  lang="scss"
  src="./SettingsGeneral.scss"
></style>
