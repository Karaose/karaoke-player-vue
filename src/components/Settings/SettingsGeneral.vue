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
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import {
  SettingsManager,
  type JudgementVisual,
} from "src/cores/managers/settings_manager";
import SettingsSelect from "./SettingsSelect.vue";

const { t } = useI18n();
const settings = SettingsManager.instance();
const judgementVisual = ref<JudgementVisual>(
  settings.getJudgementVisual(),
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
</script>

<style
  scoped
  lang="scss"
  src="./SettingsGeneral.scss"
></style>
