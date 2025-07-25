<template>
  <div class="settings-lyrics">
    <p class="label">{{ t('settings.lyrics.font_style') }}</p>
    <q-select v-model="selectedFont" :options="fontOptions" option-value="value" option-label="label" outlined
      class="font-selector" @update:model-value="handleChangeFont" />

    <div class="color-selection-container">
      <div class="color-selector">
        <p class="label">{{ t('settings.lyrics.outlined_color') }}</p>
        <q-input v-model="outlinedColor" outlined type="color" class="color-input"
          @update:model-value="handleChangeOutlinedColor" />
      </div>

      <div class="color-selector">
        <p class="label">{{ t('settings.lyrics.filled_color') }}</p>
        <q-input v-model="filledColor" outlined type="color" class="color-input"
          @update:model-value="handleChangeFilledColor" />
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { SettingsManager } from 'src/cores/managers/settings_manager';
import { Store } from 'src/cores/store';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

export default {
  name: 'SettingsLyrics',
  setup() {
    const { t } = useI18n();

    const fontOptions = [
      { label: 'Arial', value: 'Arial, sans-serif' },
      { label: 'Times New Roman', value: '"Times New Roman", serif' },
      { label: 'Courier New', value: '"Courier New", monospace' },
      { label: 'Verdana', value: 'Verdana, sans-serif' },
      { label: 'Georgia', value: 'Georgia, serif' },
      { label: 'Helvetica', value: 'Helvetica, sans-serif' },
      { label: 'Comic Sans MS', value: '"Comic Sans MS", cursive' },
      { label: 'Impact', value: 'Impact, sans-serif' },
    ];

    const savedFont = Store.getStore('settings.lyrics.font') || fontOptions[0]?.value;
    const selectedFont = ref(fontOptions.find((option) => option.value === savedFont) || fontOptions[0]);

    const defaultOutlinedColor = '#ffffff';
    const defaultFilledColor = '#000000';

    const outlinedColor = ref(SettingsManager.instance().getLyricOutlineColor() || defaultOutlinedColor);
    const filledColor = ref(SettingsManager.instance().getLyricFilledColor() || defaultFilledColor);

    const handleChangeFont = (newFont: { label: string; value: string }) => {
      selectedFont.value = newFont;
      Store.setStore('settings.lyrics.font', newFont.value);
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
      t
    };
  }
};
</script>

<style lang="scss" scoped>
.settings-lyrics {
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow: hidden;

  .label {
    margin: 0 0 4px 0;
    font-size: 14px;
    color: #ffffff;
  }

  .font-selector {
    width: 100%;
  }

  .color-selection-container {
    display: flex;
    gap: 16px;
    width: 100%;

    .color-selector {
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    .color-input {
      width: 100%;
      height: 40px;
      padding: 0;

      :deep(.q-field__control) {
        height: 40px;
        min-height: unset;
      }

      :deep(input[type="color"]) {
        width: 100%;
        height: 100%;
        cursor: pointer;
      }
    }
  }
}
</style>
