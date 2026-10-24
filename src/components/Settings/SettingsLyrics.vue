<template>
  <div class="settings-lyrics">
    <div class="setting-row">
      <p class="label">{{ t("settings.lyrics.font_style") }}</p>
      <q-select
        v-model="selectedFont"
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

    <div class="color-selection-container">
      <div class="setting-row">
        <p class="label">{{ t("settings.lyrics.outlined_color") }}</p>
        <q-btn
          flat
          no-caps
          class="color-choice"
          :label="outlinedColor"
          :aria-label="t('settings.lyrics.outlined_color')"
        >
          <span class="color-preview" :style="{ backgroundColor: outlinedColor }"></span>
          <q-popup-proxy>
            <q-color
              dark
              :model-value="outlinedColor"
              format-model="hex"
              @update:model-value="handleChangeOutlinedColor($event || outlinedColor)"
            />
          </q-popup-proxy>
        </q-btn>
      </div>

      <div class="setting-row">
        <p class="label">{{ t("settings.lyrics.filled_color") }}</p>
        <q-btn
          flat
          no-caps
          class="color-choice"
          :label="filledColor"
          :aria-label="t('settings.lyrics.filled_color')"
        >
          <span class="color-preview" :style="{ backgroundColor: filledColor }"></span>
          <q-popup-proxy>
            <q-color
              dark
              :model-value="filledColor"
              format-model="hex"
              @update:model-value="handleChangeFilledColor($event || filledColor)"
            />
          </q-popup-proxy>
        </q-btn>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { SettingsManager } from "src/cores/managers/settings_manager";
import { Store } from "src/cores/store";
import { ref } from "vue";
import { useI18n } from "vue-i18n";

export default {
  name: "SettingsLyrics",
  setup() {
    const { t } = useI18n();

    const fontOptions = [
      { label: "Arial", value: "Arial, sans-serif" },
      { label: "Times New Roman", value: '"Times New Roman", serif' },
      { label: "Courier New", value: '"Courier New", monospace' },
      { label: "Verdana", value: "Verdana, sans-serif" },
      { label: "Georgia", value: "Georgia, serif" },
      { label: "Helvetica", value: "Helvetica, sans-serif" },
      { label: "Comic Sans MS", value: '"Comic Sans MS", cursive' },
      { label: "Impact", value: "Impact, sans-serif" },
    ];

    const savedFont = Store.getStore("settings.lyrics.font") || fontOptions[0]?.value;
    const selectedFont = ref(
      fontOptions.find((option) => option.value === savedFont) || fontOptions[0],
    );

    const defaultOutlinedColor = "#ffffff";
    const defaultFilledColor = "#000000";

    const outlinedColor = ref(
      SettingsManager.instance().getLyricOutlineColor() || defaultOutlinedColor,
    );
    const filledColor = ref(SettingsManager.instance().getLyricFilledColor() || defaultFilledColor);

    const handleChangeFont = (newFont: { label: string; value: string }) => {
      selectedFont.value = newFont;
      Store.setStore("settings.lyrics.font", newFont.value);
    };

    const handleChangeOutlinedColor = (color: string) => {
      outlinedColor.value = color;
      SettingsManager.instance().setLyricOutlineColor(color);
    };

    const handleChangeFilledColor = (color: string) => {
      filledColor.value = color;
      SettingsManager.instance().setLyricFilledColor(color);
    };

    return {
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
