<template>
  <div
    ref="root"
    class="settings-directories"
  >
    <p>{{ t("settings.directories.folders_hint") }}</p>
    <section
      v-for="group in groups"
      :key="group.key"
      class="directory-folder"
    >
      <label :for="'directory-' + group.key">{{
        t(group.label)
      }}</label>
      <div class="directory-path-row">
        <input
          :id="'directory-' + group.key"
          v-model="paths[group.key]"
          :data-folder="group.key"
          data-settings-text
          :placeholder="defaults[group.key]"
          :disabled="saving"
          :inputmode="phone ? 'none' : 'text'"
          @input="status = ''"
          @keydown.enter.prevent="savePaths"
        />
        <q-btn
          v-if="desktop || native"
          no-caps
          outline
          icon="folder_open"
          :disable="saving"
          :aria-label="
            t('settings.directories.select_folder') +
            ': ' +
            t(group.label)
          "
          @click="pickFolder(group.key)"
        />
        <q-btn
          no-caps
          flat
          icon="restore"
          :disable="saving"
          :aria-label="
            t('settings.directories.reset') +
            ': ' +
            t(group.label)
          "
          @click="
            paths[group.key] = '';
            status = '';
          "
        />
      </div>
      <p
        v-if="group.key === 'songs'"
        role="status"
      >
        {{
          paths.songs.trim() !== savedPaths.songs
            ? t("settings.directories.save_to_scan")
            : songCount === null
              ? t(
                  songCountError
                    ? "settings.directories.song_count_error"
                    : "settings.directories.counting_songs",
                )
              : t("settings.directories.loaded_songs", {
                  count: songCount,
                })
        }}
      </p>
      <template v-else>
        <div
          v-if="
            paths[group.key].trim() ===
            savedPaths[group.key]
          "
          class="directory-assets"
        >
          <SettingsSelect
            :model-value="selections[group.key]"
            :options="fileOptions(group.key)"
            emit-value
            map-options
            outlined
            dense
            dark
            :aria-label="
              t(group.label) +
              ': ' +
              t('settings.directories.loaded_files')
            "
            @update:model-value="
              selectAsset(group.key, $event)
            "
          />
          <p>
            {{ t("settings.directories.loaded_files") }}:
            {{ filesFor(group.key).length }}
          </p>
          <ul v-if="filesFor(group.key).length">
            <li
              v-for="file in filesFor(group.key)"
              :key="file.path"
            >
              {{ file.name }}
            </li>
          </ul>
          <p v-else>
            {{ t("settings.directories.no_files") }}
          </p>
        </div>
        <p v-else>
          {{ t("settings.directories.save_to_scan") }}
        </p>
      </template>
    </section>
    <div class="directory-actions">
      <q-btn
        no-caps
        color="primary"
        text-color="black"
        :loading="saving"
        :label="t('settings.directories.save')"
        @click="savePaths"
      />
      <q-btn
        v-if="reloadNeeded && !dirty"
        no-caps
        outline
        icon="refresh"
        :label="t('settings.directories.reload')"
        @click="reload"
      />
    </div>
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
import { computed, nextTick, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import SettingsSelect from "./SettingsSelect.vue";
import { Capacitor } from "@capacitor/core";
import { FilePicker } from "@capawesome/capacitor-file-picker";
import {
  DirectoryManager,
  type ProjectAsset,
  type ProjectAssetFolder,
} from "src/cores/managers/directory_manager";
import {
  SettingsManager,
  type DirectoryKind,
  type DirectoryPaths,
} from "src/cores/managers/settings_manager";
import {
  isPlatformDesktop,
  isPlatformPhone,
} from "src/cores/utils/util_platform";

const { t } = useI18n();
const settings = SettingsManager.instance();
const directory = DirectoryManager.instance();
const desktop = isPlatformDesktop();
const phone = isPlatformPhone();
const native = Capacitor.isNativePlatform();
const root = ref<HTMLElement>();
const groups: { key: DirectoryKind; label: string }[] = [
  {
    key: "songs",
    label: "settings.directories.songs_path",
  },
  {
    key: "bg",
    label: "settings.directories.backgrounds_path",
  },
  {
    key: "title",
    label: "settings.directories.home_music_path",
  },
  {
    key: "waiting",
    label: "settings.directories.waiting_music_path",
  },
  {
    key: "soundfonts",
    label: "settings.directories.soundfonts_path",
  },
];

const paths = ref(settings.getDirectoryPaths());
const savedPaths = ref({ ...paths.value });
const defaults = ref<DirectoryPaths>({
  songs: "songs",
  bg: "bg",
  title: "se",
  waiting: "se",
  soundfonts: "soundfonts",
});

const snapshot = (value: DirectoryPaths) => {

  return JSON.stringify(
    groups.map((group) => value[group.key].trim()),
  );

};

const dirty = computed(
  () =>
    snapshot(paths.value) !== snapshot(savedPaths.value),
);

const reloadNeeded = ref(
  sessionStorage.getItem("directory-reload-pending") ===
    snapshot(savedPaths.value) ||
    sessionStorage.getItem("project-reload-pending") ===
      savedPaths.value.songs,
);

const saving = ref(false);
const status = ref("");
const failed = ref(false);
const songCount = ref<number | null>(null);
const songCountError = ref(false);
const assets = ref<
  Record<ProjectAssetFolder, ProjectAsset[]>
>({ bg: [], title: [], waiting: [], soundfonts: [] });

const selections = ref<Record<ProjectAssetFolder, string>>({
  bg: "",
  title: "",
  waiting: "",
  soundfonts: "",
});

function filesFor(kind: DirectoryKind) {
  return kind === "songs" ? [] : assets.value[kind];
}

function fileOptions(kind: DirectoryKind) {

  return [
    {
      label: t("settings.directories.automatic"),
      value: "",
    },
    ...filesFor(kind).map((file) => ({
      label: file.name,
      value: file.name,
    })),
  ];

}

function selectAsset(kind: DirectoryKind, value: string) {
  if (kind === "songs") {
    return;
  }
  selections.value[kind] = value;
  if (kind === "soundfonts") {
    settings.setSettingsSoundfontFile(value || null);
  } else {
    settings.setProjectAsset(kind, value || null);
  }
}

async function loadAssets() {
  songCount.value = null;
  songCountError.value = false;

  const count = directory
    .countSongs()
    .then((value) => {
      songCount.value = value;
    })
    .catch(() => {
      songCountError.value = true;
    });

  assets.value = await directory.getProjectAssets();
  for (const kind of [
    "bg",
    "title",
    "waiting",
    "soundfonts",
  ] as const) {
    const selected =
      kind === "soundfonts"
        ? settings.getSettingsSoundfontFile()
        : settings.getProjectAsset(kind);

    selectAsset(
      kind,
      assets.value[kind].some(
        (file) => file.name === selected,
      )
        ? selected!
        : "",
    );

  }
  defaults.value = await directory.getAssetDirectoryPaths({
    ...savedPaths.value,
    bg: "",
    title: "",
    waiting: "",
    soundfonts: "",
  });
  await count;
}

async function savePaths() {
  if (saving.value) {
    return;
  }
  saving.value = true;
  status.value = "";
  failed.value = false;
  try {
    const resolved = await directory.getAssetDirectoryPaths(
      paths.value,
    );
    // Validate all explicit folders before persisting any of the settings.
    for (const group of groups) {
      if (
        group.key === "songs" ||
        paths.value[group.key].trim()
      ) {
        await directory.validateDirectoryPath(
          resolved[group.key],
        );
      }
    }
    const changed = dirty.value;
    settings.setDirectoryPaths(paths.value);
    savedPaths.value = settings.getDirectoryPaths();
    paths.value = { ...savedPaths.value };
    await directory.loadProjectAssets(true);
    await loadAssets();
    reloadNeeded.value ||= changed;
    if (reloadNeeded.value) {
      sessionStorage.setItem(
        "directory-reload-pending",
        snapshot(savedPaths.value),
      );
    }
    sessionStorage.removeItem("project-reload-pending");
    status.value = t("settings.directories.saved");
  } catch {
    failed.value = true;
    status.value = t("settings.directories.path_error");
  } finally {
    saving.value = false;
  }
}

async function pickFolder(kind: DirectoryKind) {
  try {
    const folder = native
      ? (await FilePicker.pickDirectory()).path
      : await window.electronAPI.pickDirectory();
    if (folder) {
      paths.value[kind] = folder;
      status.value = "";
    }
  } catch (error) {
    if (!String(error).includes("cancel")) {
      failed.value = true;
      status.value = t("settings.directories.path_error");
    }
  }

  await nextTick();
  root.value
    ?.querySelector<HTMLInputElement>(
      'input[data-folder="' + kind + '"]',
    )
    ?.focus();
}

function reload() {
  sessionStorage.removeItem("directory-reload-pending");
  sessionStorage.removeItem("project-reload-pending");
  window.location.reload();
}

onMounted(() => {
  loadAssets().catch(console.error);
});
</script>
