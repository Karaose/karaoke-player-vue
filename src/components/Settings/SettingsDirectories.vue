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
      <div
        class="directory-path-row"
        data-settings-row
      >
        <input
          :id="'directory-' + group.key"
          v-model="paths[group.key]"
          :data-folder="group.key"
          data-settings-text
          :readonly="editingField !== group.key"
          :placeholder="defaults[group.key]"
          :disabled="saving"
          :inputmode="phone ? 'none' : 'text'"
          @click="beginEditing(group.key, $event)"
          @blur="finishEditing(group.key)"
          @input="status = ''"
          @keydown="handleInputKeyDown(group.key, $event)"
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
          :data-reset-target="group.key"
          :disable="saving"
          :aria-label="
            t('settings.directories.reset') +
            ': ' +
            t(group.label)
          "
          @click="requestReset(group.key, t(group.label))"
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
    <section class="directory-folder">
      <label for="directory-songs-host-api">{{
        t("settings.directories.songs_host_api")
      }}</label>
      <div
        class="directory-path-row"
        data-settings-row
      >
        <input
          id="directory-songs-host-api"
          v-model="songsHostApiUrl"
          type="url"
          data-folder="songsHostApi"
          data-settings-text
          :readonly="editingField !== 'songsHostApi'"
          :placeholder="
            t('settings.directories.songs_host_api_placeholder')
          "
          :disabled="saving"
          :inputmode="phone ? 'none' : 'url'"
          @click="beginEditing('songsHostApi', $event)"
          @blur="finishEditing('songsHostApi')"
          @input="status = ''"
          @keydown="handleInputKeyDown('songsHostApi', $event)"
        />
        <q-btn
          no-caps
          flat
          icon="restore"
          data-reset-target="songsHostApi"
          :disable="saving"
          :aria-label="
            t('settings.directories.reset') +
            ': ' +
            t('settings.directories.songs_host_api')
          "
          @click="
            requestReset(
              'songsHostApi',
              t('settings.directories.songs_host_api'),
            )
          "
        />
      </div>
      <p>{{ t("settings.directories.songs_host_api_hint") }}</p>
      <div class="directory-toggle-row">
        <label>{{
          t("settings.directories.songs_host_ignore_ssl")
        }}</label>
        <SettingsOnOff
          v-model="songsHostIgnoreSsl"
          :label="t('settings.directories.songs_host_ignore_ssl')"
          @update:model-value="status = ''"
        />
      </div>
      <p>
        {{
          t("settings.directories.songs_host_ignore_ssl_hint")
        }}
      </p>
    </section>
    <div class="directory-actions">
      <q-btn
        no-caps
        outline
        color="primary"
        class="directory-primary-btn"
        :loading="saving"
        :label="t('settings.directories.save')"
        @click="savePaths"
      />
    </div>
    <p
      v-if="status"
      role="status"
      :class="{ 'directory-error': failed }"
    >
      {{ status }}
    </p>
    <q-dialog
      v-model="confirmResetOpen"
      @show="onResetDialogShow"
      @hide="onResetDialogHide"
    >
      <q-card
        dark
        class="directory-reset-dialog"
        role="alertdialog"
        aria-labelledby="directory-reset-title"
      >
        <q-card-section>
          <div
            id="directory-reset-title"
            class="text-h6"
          >
            {{
              t("settings.directories.reset_confirm_title", {
                target: pendingResetLabel,
              })
            }}
          </div>
        </q-card-section>
        <q-card-section>
          {{ t("settings.directories.reset_confirm_message") }}
        </q-card-section>
        <q-card-actions
          align="right"
          class="directory-reset-actions"
        >
          <q-btn
            ref="resetCancelBtn"
            flat
            no-caps
            :label="t('settings.directories.reset_cancel')"
            @click="cancelReset"
          />
          <q-btn
            ref="resetConfirmBtn"
            no-caps
            outline
            color="primary"
            class="directory-primary-btn"
            :label="t('settings.directories.reset_confirm')"
            @click="confirmReset"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </div>
</template>

<script setup lang="ts">
import "./SettingsDirectories.scss";
import {
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
} from "vue";
import { useI18n } from "vue-i18n";
import type { QBtn } from "quasar";
import SettingsSelect from "./SettingsSelect.vue";
import SettingsOnOff from "./SettingsOnOff.vue";
import { settingsPopupKey } from "./SettingsComp.vue";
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
import { remoteKey } from "src/cores/utils/remote_key";

type ResetTarget = DirectoryKind | "songsHostApi";

const { t } = useI18n();
const settings = SettingsManager.instance();
const directory = DirectoryManager.instance();
const closePopup = inject(settingsPopupKey, null);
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
const songsHostApiUrl = ref(settings.getSongsHostApiUrl());
const songsHostIgnoreSsl = ref(
  settings.getSongsHostIgnoreSsl(),
);
const defaults = ref<DirectoryPaths>({
  songs: "songs",
  bg: "bg",
  title: "se",
  waiting: "se",
  soundfonts: "soundfonts",
});

const editingField = ref<ResetTarget | null>(null);
const confirmResetOpen = ref(false);
const pendingResetTarget = ref<ResetTarget | null>(null);
const pendingResetLabel = ref("");
const resetCancelBtn = ref<QBtn | null>(null);
const resetConfirmBtn = ref<QBtn | null>(null);
let resetDialogConsumedSelect = false;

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

function beginEditing(
  field: ResetTarget,
  event?: Event,
) {
  const input =
    (event?.currentTarget as HTMLInputElement | null) ??
    root.value?.querySelector<HTMLInputElement>(
      'input[data-folder="' + field + '"]',
    );

  if (input && input.readOnly && document.activeElement === input) {
    input.blur();
  }

  editingField.value = field;

  if (input) {
    input.readOnly = false;
    input.focus();
  }
}

function finishEditing(field?: ResetTarget) {
  if (!field || editingField.value === field) {
    editingField.value = null;
  }
}

function handleInputKeyDown(
  field: ResetTarget,
  event: KeyboardEvent,
) {
  if (editingField.value === field) {
    if (event.key === "Enter" || event.key === "Escape") {
      event.preventDefault();
      event.stopImmediatePropagation();
      finishEditing(field);
    }

    return;
  }

  if (
    event.key.length === 1 &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.metaKey
  ) {
    beginEditing(field, event);
  }
}

function getResetDialogButtons(): HTMLElement[] {
  return [
    resetCancelBtn.value?.$el as HTMLElement | undefined,
    resetConfirmBtn.value?.$el as HTMLElement | undefined,
  ].filter((button): button is HTMLElement => Boolean(button));
}

function handleResetDialogKeyDown(event: KeyboardEvent) {
  if (!confirmResetOpen.value) {
    return;
  }

  const key = remoteKey(event);

  if (key === "Escape" || key === "Backspace") {
    event.preventDefault();
    event.stopImmediatePropagation();

    if (!event.repeat) {
      cancelReset();
    }

    return;
  }

  const dialogButtons = getResetDialogButtons();

  if (
    key === "ArrowLeft" ||
    key === "ArrowRight" ||
    key === "ArrowUp" ||
    key === "ArrowDown"
  ) {
    event.preventDefault();
    event.stopImmediatePropagation();

    if (dialogButtons.length === 0) {
      return;
    }

    const active = document.activeElement as HTMLElement | null;
    const currentIndex = active ? dialogButtons.indexOf(active) : -1;
    const delta =
      key === "ArrowRight" || key === "ArrowDown" ? 1 : -1;
    const nextIndex =
      currentIndex < 0
        ? 0
        : (currentIndex + delta + dialogButtons.length) %
          dialogButtons.length;

    dialogButtons[nextIndex]?.focus();
    return;
  }

  if (key === "Enter") {
    event.preventDefault();
    event.stopImmediatePropagation();
    resetDialogConsumedSelect = true;

    if (event.repeat) {
      return;
    }

    const active = document.activeElement as HTMLElement | null;

    if (active && dialogButtons.includes(active)) {
      active.click();
    } else {
      dialogButtons[0]?.click();
    }
  }
}

function handleResetDialogKeyUp(event: KeyboardEvent) {
  if (
    resetDialogConsumedSelect &&
    remoteKey(event) === "Enter"
  ) {
    resetDialogConsumedSelect = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}

function requestReset(target: ResetTarget, label: string) {
  if (saving.value) {
    return;
  }

  pendingResetTarget.value = target;
  pendingResetLabel.value = label;
  confirmResetOpen.value = true;
}

function cancelReset() {
  confirmResetOpen.value = false;
}

function confirmReset() {
  const target = pendingResetTarget.value;

  if (target === "songsHostApi") {
    songsHostApiUrl.value = "";
  } else if (target) {
    paths.value[target] = "";
  }

  status.value = "";
  failed.value = false;
  confirmResetOpen.value = false;
}

function onResetDialogShow() {
  if (closePopup) {
    closePopup.value = cancelReset;
  }

  window.addEventListener(
    "keydown",
    handleResetDialogKeyDown,
    true,
  );
  window.addEventListener(
    "keyup",
    handleResetDialogKeyUp,
    true,
  );

  void nextTick(() => {
    const cancelEl = resetCancelBtn.value?.$el as
      | HTMLElement
      | undefined;
    cancelEl?.focus();
  });
}

function onResetDialogHide() {
  const target = pendingResetTarget.value;

  if (closePopup && closePopup.value === cancelReset) {
    closePopup.value = null;
  }

  window.removeEventListener(
    "keydown",
    handleResetDialogKeyDown,
    true,
  );
  window.removeEventListener(
    "keyup",
    handleResetDialogKeyUp,
    true,
  );
  resetDialogConsumedSelect = false;
  pendingResetTarget.value = null;

  if (target) {
    void nextTick(() => {
      root.value
        ?.querySelector<HTMLElement>(
          '[data-reset-target="' + target + '"]',
        )
        ?.focus();
    });
  }
}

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

function isValidHostApiUrl(value: string): boolean {
  const trimmed = value.trim();

  if (!trimmed) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);

    return (
      (parsed.protocol === "http:" ||
        parsed.protocol === "https:") &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

async function savePaths() {
  if (saving.value) {
    return;
  }

  saving.value = true;
  status.value = "";
  failed.value = false;

  if (!isValidHostApiUrl(songsHostApiUrl.value)) {
    failed.value = true;
    status.value = t(
      "settings.directories.songs_host_api_error",
    );
    saving.value = false;
    return;
  }

  try {
    if (
      groups.some((group) => paths.value[group.key].trim())
    ) {
      const resolved = await directory.getAssetDirectoryPaths(
        paths.value,
      );

      // Validate all explicit folders before persisting any of the settings.
      for (const group of groups) {
        if (paths.value[group.key].trim()) {
          await directory.validateDirectoryPath(
            resolved[group.key],
          );
        }
      }
    }

    settings.setDirectoryPaths(paths.value);
    settings.setSongsHostApiUrl(songsHostApiUrl.value);
    settings.setSongsHostIgnoreSsl(songsHostIgnoreSsl.value);
    sessionStorage.removeItem("directory-reload-pending");
    sessionStorage.removeItem("project-reload-pending");
    sessionStorage.setItem("reopen-settings-tab", "directories");
    sessionStorage.setItem("directory-save-status", "saved");
    window.location.reload();
  } catch {
    failed.value = true;
    status.value = t("settings.directories.path_error");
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

onMounted(() => {
  if (sessionStorage.getItem("directory-save-status") === "saved") {
    sessionStorage.removeItem("directory-save-status");
    status.value = t("settings.directories.saved");
  }

  loadAssets().catch(console.error);
});

onBeforeUnmount(() => {
  if (closePopup && closePopup.value === cancelReset) {
    closePopup.value = null;
  }

  window.removeEventListener(
    "keydown",
    handleResetDialogKeyDown,
    true,
  );
  window.removeEventListener(
    "keyup",
    handleResetDialogKeyUp,
    true,
  );
});
</script>
