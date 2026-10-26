<template>
  <div class="settings-languages setting-row">
    <p class="label">{{ $t("settings.language") }}</p>
    <SettingsSelect
      v-model="selectedLanguage"
      :aria-label="t('settings.language')"
      :options="languageOptions"
      option-value="value"
      option-label="label"
      outlined
      dense
      dark
      class="font-choice"
      @update:model-value="handleChangeLanguage"
    />
  </div>
</template>

<script lang="ts">
import SettingsSelect from "./SettingsSelect.vue";
import "./SettingsLanguages.scss";
import { Store } from "src/cores/store";
import { ref } from "vue";
import { useI18n } from "vue-i18n";

export default {
  components: { SettingsSelect },
  name: "SettingsLanguages",

  setup() {
    const { locale, t } = useI18n({ useScope: "global" });

    const languageOptions = [
      { label: "English", value: "en-US" },
      { label: "Tiếng Việt", value: "vi-VN" },
    ];

    const selectedLanguage = ref(
      languageOptions.find(
        (option) => option.value === locale.value,
      )?.label || "",
    );

    const handleChangeLanguage = (newLanguage: {
      label: string;
      value: string;
    }) => {
      locale.value = newLanguage.value;
      selectedLanguage.value = newLanguage.label;

      Store.setStore(
        "settings.language.lang",
        newLanguage.value,
      );
    };

    return {
      selectedLanguage,
      languageOptions,
      handleChangeLanguage,
      t,
    };
  },

};
</script>
