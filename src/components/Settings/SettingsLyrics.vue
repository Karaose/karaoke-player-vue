<template>
  <div class="settings-lyrics">
    <div class="setting-row">
      <p class="label">
        {{ t("settings.lyrics.font_style") }}
      </p>
      <SettingsSelect
        v-model="selectedFont"
        :aria-label="t('settings.lyrics.font_style')"
        :options="fontOptions"
        option-value="value"
        option-label="label"
        outlined
        dense
        dark
        class="font-choice"
        @update:model-value="handleChangeFont"
      />
    </div>

    <div class="setting-row">
      <p class="label">
        {{ t("settings.lyrics.countdown") }}
      </p>
      <SettingsSelect
        v-model="countdownMode"
        :options="countdownOptions"
        emit-value
        map-options
        outlined
        dense
        dark
        class="font-choice"
        :aria-label="t('settings.lyrics.countdown')"
        @update:model-value="handleChangeCountdown"
      />
    </div>

    <div class="setting-row">
      <p class="label">
        {{ t("settings.lyrics.translation_background") }}
      </p>
      <q-toggle
        v-model="translationBackground"
        dark
        color="primary"
        :aria-label="
          t('settings.lyrics.translation_background')
        "
        @update:model-value="
          handleChangeTranslationBackground
        "
      />
    </div>

    <div class="color-selection-container">
      <SettingsColorPicker
        :model-value="outlinedColor"
        :label="t('settings.lyrics.outlined_color')"
        @update:model-value="handleChangeOutlinedColor"
      />
      <SettingsColorPicker
        :model-value="filledColor"
        :label="t('settings.lyrics.filled_color')"
        @update:model-value="handleChangeFilledColor"
      />
    </div>
  </div>
</template>

<script lang="ts">
import SettingsColorPicker from "./SettingsColorPicker.vue";
import SettingsSelect from "./SettingsSelect.vue";
import { SettingsManager } from "src/cores/managers/settings_manager";
import globalEvent from "src/cores/global_events";
import { Store } from "src/cores/store";
import { ref } from "vue";
import { useI18n } from "vue-i18n";

export default {
  components: { SettingsSelect, SettingsColorPicker },
  name: "SettingsLyrics",

  setup() {
    const { t } = useI18n();
    const countdownMode = ref(
      SettingsManager.instance().getLyricCountdownMode(),
    );
    const countdownOptions = [
      { label: "3 - 2 - 1", value: "seconds" },
      {
        label: "3 - 2 - 1 - 0.9 ... 0.1 - 0",
        value: "tenths",
      },
    ];

    const handleChangeCountdown = (
      mode: "seconds" | "tenths",
    ) => {
      countdownMode.value = mode;
      SettingsManager.instance().setLyricCountdownMode(
        mode,
      );
    };

    const translationBackground = ref(
      SettingsManager.instance().getTranslationBackground(),
    );

    const handleChangeTranslationBackground = (
      enabled: boolean,
    ) => {
      translationBackground.value = enabled;
      SettingsManager.instance().setTranslationBackground(
        enabled,
      );
      globalEvent.emit(
        "player_translation_background_changed",
        { enabled },
      );
    };

    const fontOptions = [
      { label: "Arial", value: "Arial, sans-serif" },
      {
        label: "Times New Roman",
        value: '"Times New Roman", serif',
      },
      {
        label: "Courier New",
        value: '"Courier New", monospace',
      },
      { label: "Verdana", value: "Verdana, sans-serif" },
      { label: "Georgia", value: "Georgia, serif" },
      {
        label: "Helvetica",
        value: "Helvetica, sans-serif",
      },
      {
        label: "Comic Sans MS",
        value: '"Comic Sans MS", cursive',
      },
      { label: "Impact", value: "Impact, sans-serif" },
    ];

    const savedFont =
      Store.getStore("settings.lyrics.font") ||
      fontOptions[0]?.value;

    const selectedFont = ref(
      fontOptions.find(
        (option) => option.value === savedFont,
      ) || fontOptions[0],
    );

    const defaultOutlinedColor = "#ffffff";
    const defaultFilledColor = "#000000";

    const outlinedColor = ref(
      SettingsManager.instance().getLyricOutlineColor() ||
        defaultOutlinedColor,
    );
    const filledColor = ref(
      SettingsManager.instance().getLyricFilledColor() ||
        defaultFilledColor,
    );

    const handleChangeFont = (newFont: {
      label: string;
      value: string;
    }) => {
      selectedFont.value = newFont;
      Store.setStore("settings.lyrics.font", newFont.value);
    };

    const handleChangeOutlinedColor = (color: string) => {
      outlinedColor.value = color;
      SettingsManager.instance().setLyricOutlineColor(
        color,
      );
    };

    const handleChangeFilledColor = (color: string) => {
      filledColor.value = color;
      SettingsManager.instance().setLyricFilledColor(color);
    };

    return {
      handleChangeCountdown,
      countdownMode,
      countdownOptions,
      translationBackground,
      handleChangeTranslationBackground,
      selectedFont,
      fontOptions,
      outlinedColor,
      filledColor,
      handleChangeFont,
      handleChangeOutlinedColor,
      handleChangeFilledColor,
      t,
    };
  },

};
</script>

<style lang="scss" src="./SettingsLyrics.scss"></style>
