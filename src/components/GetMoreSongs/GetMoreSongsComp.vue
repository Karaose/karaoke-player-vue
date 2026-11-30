<template>
  <main
    ref="root"
    class="get-more-songs"
  >
    <header>
      <div class="get-more-songs-heading">
        <q-icon
          name="download"
          size="30px"
          class="download-icon"
        />
        <h1>{{ t("get_more_songs.title") }}</h1>
      </div>

      <div class="get-more-songs-actions">
        <div
          v-if="hasHostApi"
          class="song-filter"
        >
          <q-icon
            name="search"
            size="18px"
            class="filter-icon"
          />
          <input
            ref="searchInput"
            v-model="searchQuery"
            type="search"
            autocomplete="off"
            :readonly="!editingSearch"
            :placeholder="t('get_more_songs.search_placeholder')"
            :aria-label="t('get_more_songs.search_placeholder')"
            @click="beginSearchEditing"
            @blur="finishSearchEditing"
          />
        </div>

        <button
          v-if="hasHostApi"
          type="button"
          class="action-button"
          :disabled="loading"
          :aria-label="t('get_more_songs.refresh')"
          :title="t('get_more_songs.refresh')"
          @click="loadSongs"
        >
          <q-icon name="refresh" />
        </button>

        <button
          type="button"
          class="action-button"
          :aria-label="t('get_more_songs.open_settings')"
          :title="t('get_more_songs.open_settings')"
          @click="openDirectorySettings"
        >
          <q-icon name="tune" />
        </button>

        <button
          type="button"
          class="back-button"
          @click="goBack"
        >
          <q-icon name="arrow_back" />
          {{ t("get_more_songs.menu") }}
        </button>
      </div>
    </header>

    <div
      v-if="downloadError"
      class="status-banner status-banner--error"
      role="alert"
    >
      <div class="status-banner-text">
        <q-icon
          name="error_outline"
          size="20px"
        />
        <span>{{ downloadError }}</span>
      </div>
      <div class="status-banner-actions">
        <button
          v-if="downloadErrorNeedsSettings"
          type="button"
          class="banner-settings-button"
          @click="openDirectorySettings"
        >
          <q-icon name="folder_open" />
          {{ t("get_more_songs.open_settings") }}
        </button>
        <button
          type="button"
          class="banner-close-button"
          :aria-label="t('edit_songs_dialog.close')"
          @click="clearFeedback"
        >
          <q-icon name="close" />
        </button>
      </div>
    </div>

    <div
      v-else-if="downloadSuccess"
      class="status-banner status-banner--success"
      role="status"
    >
      <div class="status-banner-text">
        <q-icon
          name="check_circle"
          size="20px"
        />
        <span>{{ downloadSuccess }}</span>
      </div>
      <button
        type="button"
        class="banner-close-button"
        :aria-label="t('edit_songs_dialog.close')"
        @click="clearFeedback"
      >
        <q-icon name="close" />
      </button>
    </div>

    <section
      class="get-more-songs-content"
      :class="{ 'has-list': hasHostApi && !loading && !loadError && filteredSongs.length > 0 }"
    >
      <div
        v-if="!hasHostApi"
        class="get-more-songs-state"
      >
        <q-icon
          name="cloud_off"
          size="56px"
        />
        <h2>{{ t("get_more_songs.missing_host_title") }}</h2>
        <p>{{ t("get_more_songs.missing_host_description") }}</p>
        <button
          type="button"
          class="primary-button"
          @click="openDirectorySettings"
        >
          <q-icon name="settings" />
          {{ t("get_more_songs.open_settings") }}
        </button>
      </div>

      <div
        v-else-if="loading"
        class="get-more-songs-state"
      >
        <q-spinner
          color="primary"
          size="44px"
        />
        <p>{{ t("get_more_songs.loading") }}</p>
      </div>

      <div
        v-else-if="loadError"
        class="get-more-songs-state"
        role="alert"
      >
        <q-icon
          name="warning_amber"
          size="56px"
          class="state-error-icon"
        />
        <h2>{{ t("get_more_songs.load_failed_title") }}</h2>
        <p>{{ loadError }}</p>
        <div class="state-actions">
          <button
            type="button"
            class="primary-button"
            @click="loadSongs"
          >
            <q-icon name="refresh" />
            {{ t("get_more_songs.retry") }}
          </button>
          <button
            type="button"
            class="secondary-button"
            @click="openDirectorySettings"
          >
            <q-icon name="settings" />
            {{ t("get_more_songs.open_settings") }}
          </button>
        </div>
      </div>

      <div
        v-else-if="songs.length === 0"
        class="get-more-songs-state"
      >
        <q-icon
          name="library_music"
          size="56px"
        />
        <h2>{{ t("get_more_songs.no_songs_title") }}</h2>
        <p>{{ t("get_more_songs.no_songs_description") }}</p>
      </div>

      <div
        v-else-if="filteredSongs.length === 0"
        class="get-more-songs-state"
      >
        <q-icon
          name="search_off"
          size="56px"
        />
        <h2>{{ t("get_more_songs.no_matches_title") }}</h2>
        <p>{{ t("get_more_songs.no_matches_description") }}</p>
      </div>

      <div
        v-else
        class="song-list"
        role="list"
      >
        <article
          v-for="song in filteredSongs"
          :key="song.id"
          class="song-card"
          role="listitem"
        >
          <div class="song-info">
            <div class="song-title-row">
              <span
                v-if="song.number"
                class="song-number"
              >
                #{{ song.number }}
              </span>
              <h2 class="song-title">{{ song.title }}</h2>
              <span
                v-if="isInstalled(song)"
                class="song-badge song-badge--installed"
              >
                <q-icon
                  name="check"
                  size="14px"
                />
                {{ t("get_more_songs.installed") }}
              </span>
            </div>

            <div class="song-meta">
              <span v-if="song.artist">{{ song.artist }}</span>
              <span v-if="song.charter">
                {{ t("player.title.charter") }}: {{ song.charter }}
              </span>
              <span v-if="song.audioType">
                {{ song.audioType.toUpperCase() }}
              </span>
              <span v-if="song.bpm">{{ song.bpm }} BPM</span>
            </div>
          </div>

          <div class="song-actions">
            <button
              type="button"
              class="download-button"
              :class="{ 'is-installed': isInstalled(song) }"
              :disabled="!song.downloadUrl || downloadingId !== null"
              @click="handleDownload(song)"
            >
              <q-spinner
                v-if="downloadingId === song.id"
                size="16px"
              />
              <q-icon
                v-else
                :name="isInstalled(song) ? 'download_done' : 'download'"
                size="18px"
              />
              <span>
                {{
                  downloadingId === song.id
                    ? t("get_more_songs.downloading")
                    : !song.downloadUrl
                      ? t("get_more_songs.unavailable")
                      : isInstalled(song)
                        ? t("get_more_songs.redownload")
                        : t("get_more_songs.download")
                }}
              </span>
            </button>
          </div>
        </article>
      </div>
    </section>

    <footer class="get-more-songs-hints">
      <KeyboardLabel
        :icons="[
          'keyboard_arrow_left',
          'keyboard_arrow_right',
          'keyboard_arrow_up',
          'keyboard_arrow_down',
        ]"
        :label="t('get_more_songs.navigate')"
      />
      <KeyboardLabel
        icon="keyboard_return"
        :label="t('get_more_songs.select')"
      />
      <KeyboardLabel
        v-if="hasHostApi"
        key-label="/"
        :label="t('get_more_songs.search')"
        @click="beginSearchEditing"
      />
      <KeyboardLabel
        icon="arrow_back"
        :label="t('get_more_songs.menu')"
        @click="goBack"
      />
      <KeyboardLabel
        icon="settings"
        :label="t('get_more_songs.open_settings')"
        @click="openDirectorySettings"
      />
    </footer>
  </main>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
} from "vue";
import { useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { App } from "@capacitor/app";
import {
  Capacitor,
  type PluginListenerHandle,
} from "@capacitor/core";
import KeyboardLabel from "src/commons/KeyboardLabel.vue";
import { SettingsManager } from "src/cores/managers/settings_manager";
import {
  SongHostError,
  downloadAndInstallSong,
  fetchHostSongs,
  getInstalledSongNumbers,
  type HostSongEntry,
} from "src/cores/get_more_songs/song_host_api";
import { remoteKey } from "src/cores/utils/remote_key";

const { t } = useI18n();
const router = useRouter();
const settings = SettingsManager.instance();

const root = ref<HTMLElement | null>(null);
const searchInput = ref<HTMLInputElement | null>(null);
const editingSearch = ref(false);
const hostApiUrl = ref(settings.getSongsHostApiUrl().trim());
const songs = ref<HostSongEntry[]>([]);
const installedNumbers = ref<Set<string>>(new Set());
const searchQuery = ref("");
const loading = ref(false);
const loadError = ref("");
const downloadingId = ref<string | null>(null);
const downloadError = ref("");
const downloadErrorNeedsSettings = ref(false);
const downloadSuccess = ref("");

let alive = true;
let androidBackListener: PluginListenerHandle | undefined;
let consumedSelect = false;

const hasHostApi = computed(() => {
  return hostApiUrl.value.length > 0;
});

const filteredSongs = computed(() => {
  const query = searchQuery.value.trim().toLowerCase();

  if (!query) {
    return songs.value;
  }

  return songs.value.filter((song) => {
    return (
      song.title.toLowerCase().includes(query) ||
      song.artist.toLowerCase().includes(query) ||
      song.charter.toLowerCase().includes(query) ||
      String(song.number).includes(query)
    );
  });
});

function focusControl(element?: HTMLElement | null) {
  if (!element) {
    return;
  }

  element.focus();
  element.scrollIntoView({
    block: "nearest",
    inline: "nearest",
  });
}

function getControls(selector: string): HTMLElement[] {
  return Array.from(
    root.value?.querySelectorAll<HTMLElement>(selector) ?? [],
  ).filter((element) => {
    return (
      element.getClientRects().length > 0 &&
      !element.matches(':disabled, [aria-disabled="true"]')
    );
  });
}

function beginSearchEditing() {
  if (!searchInput.value) {
    return;
  }

  if (
    searchInput.value.readOnly &&
    document.activeElement === searchInput.value
  ) {
    searchInput.value.blur();
  }

  editingSearch.value = true;
  searchInput.value.readOnly = false;
  focusControl(searchInput.value);
}

function finishSearchEditing() {
  editingSearch.value = false;

  if (searchInput.value) {
    searchInput.value.readOnly = true;
  }
}

function focusInitialControl() {
  const songButtons = getControls(".song-list .download-button");
  const stateButtons = getControls(".get-more-songs-state button");
  const headerControls = getControls("header input, header button");

  focusControl(
    songButtons[0] ?? stateButtons[0] ?? headerControls[0],
  );
}

function goBack() {
  void router.push("/");
}

function openDirectorySettings() {
  void router.push({
    path: "/",
    query: { settings: "open", settingsTab: "directories" },
  });
}

function clearFeedback() {
  downloadError.value = "";
  downloadErrorNeedsSettings.value = false;
  downloadSuccess.value = "";
}

function isInstalled(song: HostSongEntry): boolean {
  if (!song.number) {
    return false;
  }

  return installedNumbers.value.has(String(song.number));
}

function describeError(error: unknown): string {
  if (error instanceof SongHostError) {
    switch (error.code) {
      case "missing_host_api":
        return t("get_more_songs.missing_host_description");
      case "invalid_host_api":
        return t("get_more_songs.invalid_host_error");
      case "missing_songs_dir":
        return t("get_more_songs.missing_songs_dir_error");
      case "invalid_songs_dir":
        return t("get_more_songs.invalid_songs_dir_error");
      case "missing_download_url":
        return t("get_more_songs.missing_download_url_error");
      case "unsupported_platform":
        return t("get_more_songs.unsupported_platform_error");
      case "invalid_response":
        return t("get_more_songs.invalid_response_error");
      case "network_error":
        return t("get_more_songs.network_error");
      case "install_failed":
        return t("get_more_songs.install_failed_error");
    }
  }

  return t("get_more_songs.network_error");
}

async function loadSongs() {
  hostApiUrl.value = settings.getSongsHostApiUrl().trim();
  loadError.value = "";

  if (!hostApiUrl.value) {
    songs.value = [];
    await nextTick();

    if (alive) {
      focusInitialControl();
    }

    return;
  }

  loading.value = true;

  try {
    const ignoreSsl = settings.getSongsHostIgnoreSsl();
    const [fetchedSongs, installed] = await Promise.all([
      fetchHostSongs(hostApiUrl.value, ignoreSsl),
      getInstalledSongNumbers(),
    ]);

    if (!alive) {
      return;
    }

    songs.value = fetchedSongs;
    installedNumbers.value = installed;
  } catch (error) {
    if (!alive) {
      return;
    }

    songs.value = [];
    loadError.value = describeError(error);
  } finally {
    if (alive) {
      loading.value = false;
      await nextTick();

      if (alive) {
        focusInitialControl();
      }
    }
  }
}

async function handleDownload(song: HostSongEntry) {
  if (downloadingId.value !== null) {
    return;
  }

  clearFeedback();
  downloadingId.value = song.id;

  try {
    await downloadAndInstallSong(
      song,
      settings.getSongsHostIgnoreSsl(),
    );

    if (!alive) {
      return;
    }

    if (song.number) {
      const next = new Set(installedNumbers.value);
      next.add(String(song.number));
      installedNumbers.value = next;
    }

    downloadSuccess.value = t("get_more_songs.download_success", {
      title: song.title,
    });
  } catch (error) {
    if (!alive) {
      return;
    }

    downloadErrorNeedsSettings.value =
      error instanceof SongHostError &&
      (error.code === "missing_songs_dir" ||
        error.code === "invalid_songs_dir");

    downloadError.value = describeError(error);

    if (downloadErrorNeedsSettings.value) {
      await nextTick();

      if (alive) {
        const bannerButtons = getControls(".status-banner button");
        focusControl(bannerButtons[0]);
      }
    }
  } finally {
    if (alive) {
      downloadingId.value = null;
    }
  }
}

function handleBack() {
  if (editingSearch.value) {
    finishSearchEditing();
    searchInput.value?.blur();
    focusControl(searchInput.value);
    return;
  }

  goBack();
}

function handleKeyDown(event: KeyboardEvent) {
  const key = remoteKey(event);

  if (
    key === "Tab" ||
    event.keyCode === 9 ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey ||
    event.isComposing ||
    event.keyCode === 229
  ) {
    return;
  }

  if (
    key === "Escape" ||
    (key === "Backspace" && !editingSearch.value)
  ) {
    event.preventDefault();
    event.stopImmediatePropagation();

    if (!event.repeat) {
      handleBack();
    }

    return;
  }

  const active = document.activeElement as HTMLElement | null;
  const inSearch = active === searchInput.value;

  if (key === "Enter") {
    event.preventDefault();
    event.stopImmediatePropagation();
    consumedSelect = true;

    if (event.repeat) {
      return;
    }

    if (inSearch) {
      if (editingSearch.value) {
        finishSearchEditing();
        const songButtons = getControls(
          ".song-list .download-button",
        );

        if (songButtons[0]) {
          focusControl(songButtons[0]);
        }
      } else {
        beginSearchEditing();
        searchInput.value?.click();
      }
    } else if (
      active?.matches("button") &&
      !active.matches(":disabled")
    ) {
      active.click();
    } else {
      focusInitialControl();
    }

    return;
  }

  if (
    inSearch &&
    event.key.length === 1 &&
    !editingSearch.value
  ) {
    beginSearchEditing();
    return;
  }

  if (
    inSearch &&
    editingSearch.value &&
    (key === "ArrowLeft" || key === "ArrowRight")
  ) {
    return;
  }

  if (key === "/" && !inSearch && hasHostApi.value) {
    event.preventDefault();
    beginSearchEditing();
    return;
  }

  if (
    key !== "ArrowLeft" &&
    key !== "ArrowRight" &&
    key !== "ArrowUp" &&
    key !== "ArrowDown"
  ) {
    return;
  }

  event.preventDefault();
  event.stopImmediatePropagation();
  finishSearchEditing();

  const header = getControls("header input, header button");
  const banner = getControls(".status-banner button");
  const songsList = getControls(".song-list .download-button");
  const stateButtons = getControls(".get-more-songs-state button");
  const footer = getControls(".get-more-songs-hints button");

  const headerIndex = active ? header.indexOf(active) : -1;
  const bannerIndex = active ? banner.indexOf(active) : -1;
  const songIndex = active ? songsList.indexOf(active) : -1;
  const stateIndex = active ? stateButtons.indexOf(active) : -1;
  const footerIndex = active ? footer.indexOf(active) : -1;

  if (headerIndex >= 0) {
    if (key === "ArrowLeft" || key === "ArrowRight") {
      focusControl(
        header[
          (headerIndex +
            (key === "ArrowRight" ? 1 : -1) +
            header.length) %
            header.length
        ],
      );
    } else if (key === "ArrowDown") {
      focusControl(
        banner[0] ?? songsList[0] ?? stateButtons[0] ?? footer[0],
      );
    }

    return;
  }

  if (bannerIndex >= 0) {
    if (key === "ArrowLeft" || key === "ArrowRight") {
      focusControl(
        banner[
          (bannerIndex +
            (key === "ArrowRight" ? 1 : -1) +
            banner.length) %
            banner.length
        ],
      );
    } else if (key === "ArrowUp") {
      focusControl(searchInput.value ?? header[0]);
    } else if (key === "ArrowDown") {
      focusControl(songsList[0] ?? stateButtons[0] ?? footer[0]);
    }

    return;
  }

  if (songIndex >= 0) {
    if (key === "ArrowUp") {
      focusControl(
        songIndex > 0
          ? songsList[songIndex - 1]
          : (banner[0] ?? searchInput.value ?? header[0]),
      );
    } else if (key === "ArrowDown") {
      focusControl(songsList[songIndex + 1] ?? footer[0]);
    }

    return;
  }

  if (stateIndex >= 0) {
    if (key === "ArrowLeft" || key === "ArrowRight") {
      focusControl(
        stateButtons[
          (stateIndex +
            (key === "ArrowRight" ? 1 : -1) +
            stateButtons.length) %
            stateButtons.length
        ],
      );
    } else if (key === "ArrowUp") {
      focusControl(banner[0] ?? searchInput.value ?? header[0]);
    } else if (key === "ArrowDown") {
      focusControl(footer[0]);
    }

    return;
  }

  if (footerIndex >= 0) {
    if (key === "ArrowLeft" || key === "ArrowRight") {
      focusControl(
        footer[
          (footerIndex +
            (key === "ArrowRight" ? 1 : -1) +
            footer.length) %
            footer.length
        ],
      );
    } else if (key === "ArrowUp") {
      focusControl(
        songsList.at(-1) ??
          stateButtons.at(-1) ??
          banner.at(-1) ??
          header[0],
      );
    }

    return;
  }

  focusInitialControl();
}

function handleKeyUp(event: KeyboardEvent) {
  if (consumedSelect && remoteKey(event) === "Enter") {
    consumedSelect = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}

onMounted(() => {
  window.addEventListener("keydown", handleKeyDown, true);
  window.addEventListener("keyup", handleKeyUp, true);

  if (
    Capacitor.isNativePlatform() &&
    Capacitor.getPlatform() === "android"
  ) {
    void App.addListener("backButton", () => {
      if (alive) {
        handleBack();
      }
    }).then((listener) => {
      if (alive) {
        androidBackListener = listener;
      } else {
        void listener.remove();
      }
    });
  }

  void loadSongs();
});

onBeforeUnmount(() => {
  alive = false;
  void androidBackListener?.remove();
  window.removeEventListener(
    "keydown",
    handleKeyDown,
    true,
  );
  window.removeEventListener(
    "keyup",
    handleKeyUp,
    true,
  );
});
</script>

<style
  scoped
  lang="scss"
  src="./GetMoreSongsComp.scss"
></style>
