<template>
  <q-dialog v-model="open" @hide="emit('closed')">
    <div class="settings-comp" style="width: 720px; max-width: 95vw">
      <q-card dark class="settings-dialog" role="region" :aria-label="t('settings.title')">
        <q-card-section class="settings-heading">
          <h2>{{ t("settings.title") }}</h2>
          <q-btn
            flat
            round
            dense
            icon="close"
            :aria-label="t('settings.close')"
            @click="open = false"
          />
        </q-card-section>

        <q-separator dark />

        <div class="settings-body">
          <q-tabs v-model="activeTab" vertical class="settings-tabs" active-color="light-green-4">
            <q-tab name="general" icon="tune" :label="t('settings.general.tab')" no-caps />
            <q-tab name="sounds" icon="volume_up" :label="t('settings.sounds.tab')" no-caps />
            <q-tab name="locales" icon="translate" :label="t('settings.locales')" no-caps />
            <q-tab name="lyrics" icon="lyrics" :label="t('settings.lyrics.tab')" no-caps />
            <q-tab
              name="directories"
              icon="folder_open"
              :label="t('settings.directories.tab')"
              no-caps
            />
          </q-tabs>

          <q-separator dark vertical />

          <q-tab-panels v-model="activeTab" class="settings-panel">
            <q-tab-panel name="general">
              <h6>{{ t("settings.general.tab") }}</h6>
              <SettingsGeneral />
            </q-tab-panel>
            <q-tab-panel name="sounds">
              <h6>{{ t("settings.sounds.tab") }}</h6>
              <SettingsSounds />
            </q-tab-panel>
            <q-tab-panel name="locales">
              <h6>{{ t("settings.locales") }}</h6>
              <SettingsLanguages />
            </q-tab-panel>
            <q-tab-panel name="lyrics">
              <h6>{{ t("settings.lyrics.tab") }}</h6>
              <SettingsLyrics />
            </q-tab-panel>
            <q-tab-panel name="directories">
              <h6>{{ t("settings.directories.tab") }}</h6>
              <SettingsDirectories />
            </q-tab-panel>
          </q-tab-panels>
        </div>
      </q-card>
    </div>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useI18n } from "vue-i18n";
import SettingsDirectories from "./SettingsDirectories.vue";
import SettingsLanguages from "./SettingsLanguages.vue";
import SettingsLyrics from "./SettingsLyrics.vue";
import SettingsGeneral from "./SettingsGeneral.vue";
import SettingsSounds from "./SettingsSounds.vue";

const open = defineModel<boolean>({ required: true });
const emit = defineEmits<{ closed: [] }>();
const { t } = useI18n();
const activeTab = ref("general");
</script>

<style lang="scss" src="./SettingsComp.scss"></style>
