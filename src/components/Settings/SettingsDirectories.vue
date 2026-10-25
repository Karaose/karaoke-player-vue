<template>
  <div class="settings-directories">
    <label for="songs-path">{{
      t("settings.directories.songs_path")
    }}</label>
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
    <p id="songs-path-hint">
      {{ t("settings.directories.songs_hint") }}
    </p>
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
        color="primary"
        text-color="black"
        :loading="saving"
        :label="t('settings.directories.save')"
        @click="savePath"
      />
      <q-btn
        no-caps
        flat
        :label="t('settings.directories.reset')"
        @click="resetPath"
      />
    </div>
    <q-btn
      v-if="reloadNeeded && songsPath.trim() === savedPath"
      no-caps
      outline
      icon="refresh"
      :label="t('settings.directories.reload')"
      @click="reload"
    />
    <section
      v-for="group in assetGroups"
      :key="group.key"
      class="directory-assets"
    >
      <h6>
        {{ group.label }} ({{
          assets[group.folder].length
        }})
      </h6>
      <SettingsSelect
        :model-value="selections[group.key]"
        :options="[
          {
            label: t('settings.directories.automatic'),
            value: '',
          },
          ...assets[group.folder].map((file) => ({
            label: file.name,
            value: file.name,
          })),
        ]"
        emit-value
        map-options
        outlined
        dense
        dark
        :aria-label="group.label"
        @update:model-value="selectAsset(group.key, $event)"
      />
      <ul v-if="assets[group.folder].length">
        <li
          v-for="file in assets[group.folder]"
          :key="file.path"
        >
          {{ file.name }}
        </li>
      </ul>
      <p v-else>{{ t("settings.directories.no_files") }}</p>
    </section>
    <p
      v-if="status"
      role="status"
      :class="{ 'directory-error': failed }"
    >
      {{ status }}
    </p>
  </div>
</template>

<script setup lang="ts">
import "./SettingsDirectories.scss";
import { onMounted, ref } from "vue";
import SettingsSelect from "./SettingsSelect.vue";
import type {
  ProjectAsset,
  ProjectAssetFolder,
} from "src/cores/managers/directory_manager";
import { useI18n } from "vue-i18n";
import {
  Directory,
  Filesystem,
} from "@capacitor/filesystem";
import { DirectoryManager } from "src/cores/managers/directory_manager";
import { SettingsManager } from "src/cores/managers/settings_manager";
import {
  isPlatformDesktop,
  isPlatformPhone,
} from "src/cores/utils/util_platform";

const { t } = useI18n();
const desktop = isPlatformDesktop();
const songsPath = ref(
  SettingsManager.instance().getSongsPath(),
);
const defaultPath = ref("songs");
const pathInput = ref<HTMLInputElement>();
const saving = ref(false);
const status = ref("");
const failed = ref(false);
const savedPath = ref(songsPath.value);
const reloadNeeded = ref(
  sessionStorage.getItem("project-reload-pending") ===
    savedPath.value,
);
const assets = ref<
  Record<ProjectAssetFolder, ProjectAsset[]>
>({ bg: [], se: [], soundfonts: [] });
type AssetChoice =
  | "bg"
  | "title"
  | "waiting"
  | "soundfonts";
const assetGroups: {
  key: AssetChoice;
  folder: ProjectAssetFolder;
  label: string;
}[] = [
  {
    key: "bg",
    folder: "bg",
    label: t("settings.directories.background_files"),
  },
  {
    key: "title",
    folder: "se",
    label: t("settings.sounds.homeMusic") + " (se)",
  },
  {
    key: "waiting",
    folder: "se",
    label: t("settings.sounds.waitingMusic") + " (se)",
  },
  {
    key: "soundfonts",
    folder: "soundfonts",
    label: t("settings.sounds.soundfont"),
  },
];
const selections = ref<Record<AssetChoice, string>>({
  bg: "",
  title: "",
  waiting: "",
  soundfonts: "",
});
async function loadAssets() {
  assets.value =
    await DirectoryManager.instance().getProjectAssets();
  const settings = SettingsManager.instance();
  selections.value = {
    bg: settings.getProjectAsset("bg") ?? "",
    title: settings.getProjectAsset("title") ?? "",
    waiting: settings.getProjectAsset("waiting") ?? "",
    soundfonts: settings.getSettingsSoundfontFile() ?? "",
  };
}
function selectAsset(kind: AssetChoice, value: string) {
  selections.value[kind] = value;
  if (kind === "soundfonts")
    SettingsManager.instance().setSettingsSoundfontFile(
      value || null,
    );
  else
    SettingsManager.instance().setProjectAsset(
      kind,
      value || null,
    );
}
function reload() {
  sessionStorage.removeItem("project-reload-pending");
  window.location.reload();
}

onMounted(async () => {
  defaultPath.value =
    await DirectoryManager.getSongsPath("");
  await loadAssets().catch(console.error);
});

async function savePath() {
  if (saving.value) return;
  saving.value = true;
  status.value = "";
  failed.value = false;
  try {
    const path = await DirectoryManager.getSongsPath(
      songsPath.value,
    );

    if (desktop) {
      await window.electronAPI.openDirectory(path);
    } else if (isPlatformPhone()) {
      await Filesystem.readdir({
        path,
        directory: Directory.External,
      });
    }

    const changed =
      songsPath.value.trim() !== savedPath.value;
    SettingsManager.instance().setSongsPath(
      songsPath.value,
    );
    songsPath.value =
      SettingsManager.instance().getSongsPath();
    savedPath.value = songsPath.value;
    reloadNeeded.value ||= changed;
    if (reloadNeeded.value)
      sessionStorage.setItem(
        "project-reload-pending",
        savedPath.value,
      );
    await DirectoryManager.instance().loadProjectAssets(
      true,
    );
    await loadAssets();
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

async function resetPath() {
  songsPath.value = "";
  await savePath();
}
</script>
