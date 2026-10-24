<template>
  <div class="settings-directories">
    <label for="songs-path">{{ t("settings.directories.songs_path") }}</label>
    <input
      id="songs-path"
      ref="pathInput"
      v-model="songsPath"
      data-settings-text
      :placeholder="defaultPath"
      aria-describedby="songs-path-hint"
      @input="status = ''"
      @keydown.enter.prevent="savePath"
    />
    <p id="songs-path-hint">{{ t("settings.directories.songs_hint") }}</p>
    <div class="directory-actions">
      <q-btn
        v-if="desktop"
        no-caps
        outline
        icon="folder_open"
        :label="t('settings.directories.select_folder')"
        @click="pickFolder"
      />
      <q-btn
        no-caps
        color="light-green-4"
        text-color="black"
        :loading="saving"
        :label="t('settings.directories.save')"
        @click="savePath"
      />
      <q-btn no-caps flat :label="t('settings.directories.reset')" @click="resetPath" />
    </div>
    <p v-if="status" role="status" :class="{ 'directory-error': failed }">{{ status }}</p>
  </div>
</template>

<script setup lang="ts">
import "./SettingsDirectories.scss";
import { onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { DirectoryManager } from "src/cores/managers/directory_manager";
import { SettingsManager } from "src/cores/managers/settings_manager";
import { isPlatformDesktop, isPlatformPhone } from "src/cores/utils/util_platform";

const { t } = useI18n();
const desktop = isPlatformDesktop();
const songsPath = ref(SettingsManager.instance().getSongsPath());
const defaultPath = ref("songs");
const pathInput = ref<HTMLInputElement>();
const saving = ref(false);
const status = ref("");
const failed = ref(false);

onMounted(async () => {
  defaultPath.value = await DirectoryManager.getSongsPath("");
});

async function savePath() {
  if (saving.value) return;
  saving.value = true;
  status.value = "";
  failed.value = false;
  try {
    const path = await DirectoryManager.getSongsPath(songsPath.value);

    console.log("path", path);
    if (desktop) {
      await window.electronAPI.openDirectory(path);
    } else if (isPlatformPhone()) {
      await Filesystem.readdir({ path, directory: Directory.External });
    }

    SettingsManager.instance().setSongsPath(songsPath.value);
    songsPath.value = SettingsManager.instance().getSongsPath();
    status.value = t("settings.directories.saved");
  } catch {
    failed.value = true;
    status.value = t("settings.directories.path_error");
  } finally {
    saving.value = false;
  }
}

async function pickFolder() {
  try {
    const folder = await window.electronAPI.pickDirectory();
    if (folder) {
      songsPath.value = folder;
      status.value = "";
    }
  } catch {
    failed.value = true;
    status.value = t("settings.directories.path_error");
  }
  pathInput.value?.focus();
}

function resetPath() {
  SettingsManager.instance().setSongsPath("");
  songsPath.value = "";
  failed.value = false;
  status.value = t("settings.directories.saved");
}
</script>
