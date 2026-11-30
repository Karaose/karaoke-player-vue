<template>
  <main
    ref="searchRoot"
    class="online-karaoke"
    :class="{ 'online-karaoke--playing': selectedVideo }"
  >
    <header v-show="!selectedVideo">
      <div class="online-heading">
        <svg
          class="youtube-logo"
          viewBox="0 0 36 26"
          role="img"
          aria-label="YouTube"
        >
          <rect
            width="36"
            height="26"
            rx="7"
            fill="#ff0033"
          />
          <path
            d="M14 7.5 24 13 14 18.5Z"
            fill="#fff"
          />
        </svg>
        <div class="online-brand-text">
          <h1>{{ t("online_karaoke.title") }}</h1>
          <p>Powered by Youtube</p>
        </div>
      </div>
      <div class="online-search-tools">
        <form
          class="online-search"
          role="search"
          @submit.prevent="search"
        >
          <label
            class="sr-only"
            for="online-song-search"
            >{{ t("online_karaoke.search_label") }}</label
          >
          <input
            id="online-song-search"
            ref="searchInput"
            v-model="query"
            type="search"
            maxlength="160"
            autocomplete="off"
            :readonly="!editingSearch"
            :title="t('online_karaoke.edit_search')"
            @click="beginSearchEditing"
            @blur="finishSearchEditing"
            :placeholder="
              t('online_karaoke.search_placeholder')
            "
          />
          <button
            type="submit"
            class="search-icon-button"
            :disabled="
              loading || !query.trim() || !available
            "
            :aria-label="
              t(
                loading
                  ? 'online_karaoke.searching'
                  : 'online_karaoke.search',
              )
            "
            :title="t('online_karaoke.search')"
          >
            <q-spinner
              v-if="loading"
              size="20px"
            />
            <q-icon
              v-else
              name="search"
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            class="search-settings-button"
            :aria-label="
              t('online_karaoke.search_settings')
            "
            :title="t('online_karaoke.search_settings')"
            @click="openSearchSettings"
          >
            <q-icon
              name="tune"
              aria-hidden="true"
            />
          </button>
        </form>
      </div>
      <button
        type="button"
        class="back-button"
        @click="selectedVideo ? closePlayback() : goBack()"
      >
        <q-icon name="arrow_back" />
        {{
          t(
            selectedVideo
              ? "online_karaoke.back_to_results"
              : "online_karaoke.menu",
          )
        }}
      </button>
    </header>

    <OnlineVideoPlayer
      v-if="selectedVideo"
      :key="selectedVideo.id"
      :video-id="selectedVideo.id"
      :title="selectedVideo.title"
      :channel="selectedVideo.channel"
      @close="closePlayback"
    />

    <div v-show="!selectedVideo">
      <p
        v-if="!available"
        class="online-notice"
        role="status"
      >
        {{ t("online_karaoke.configuration_required") }}
      </p>
      <p
        v-if="error"
        class="online-error"
        role="alert"
      >
        {{ error }}
      </p>

      <section
        class="online-results"
        :aria-label="t('online_karaoke.results')"
        :aria-busy="loading"
      >
        <div
          v-if="loading"
          class="online-empty"
          role="status"
        >
          <q-spinner
            size="40px"
            color="primary"
          />
          <p>{{ t("online_karaoke.searching") }}</p>
        </div>
        <template v-else-if="videos.length">
          <p
            class="result-summary"
            role="status"
          >
            {{
              t("online_karaoke.results_for", {
                query: searchedQuery,
              })
            }}
          </p>
          <div class="video-grid">
            <button
              v-for="video in videos"
              :key="video.id"
              ref="resultButtons"
              type="button"
              class="video-card"
              :aria-label="
                t('online_karaoke.play_video', {
                  title: video.title,
                })
              "
              @click="play(video)"
            >
              <div class="video-thumbnail">
                <img
                  :src="video.thumbnail"
                  alt=""
                  loading="lazy"
                  referrerpolicy="no-referrer"
                />
                <span
                  v-if="video.duration"
                  class="video-duration"
                  >{{ video.duration }}</span
                >
                <span class="video-play"
                  ><q-icon name="play_arrow"
                /></span>
              </div>
              <div class="video-details">
                <h2>{{ video.title }}</h2>
                <p
                  v-if="video.description"
                  class="video-description"
                >
                  {{ video.description }}
                </p>
                <p>{{ video.channel }}</p>
                <span class="video-source">YouTube</span>
              </div>
            </button>
          </div>
        </template>
        <div
          v-else-if="!error"
          class="online-empty"
        >
          <q-icon
            :name="searched ? 'search_off' : 'mic'"
            size="56px"
          />
          <h2>
            {{
              t(
                searched
                  ? "online_karaoke.no_results"
                  : "online_karaoke.start_title",
              )
            }}
          </h2>
          <p>
            {{
              t(
                searched
                  ? "online_karaoke.try_again"
                  : "online_karaoke.start_hint",
              )
            }}
          </p>
        </div>
      </section>
    </div>

    <footer
      v-if="!selectedVideo"
      class="online-hints"
    >
      <KeyboardLabel
        v-if="!selectedVideo"
        :icons="[
          'keyboard_arrow_left',
          'keyboard_arrow_right',
          'keyboard_arrow_up',
          'keyboard_arrow_down',
        ]"
        :label="t('online_karaoke.navigate')"
      />
      <KeyboardLabel
        v-if="!selectedVideo"
        icon="keyboard_return"
        :label="t('online_karaoke.choose')"
      />
      <KeyboardLabel
        v-if="!selectedVideo"
        key-label="/"
        :label="t('online_karaoke.search')"
        @click="searchInput?.focus()"
      />
      <KeyboardLabel
        icon="arrow_back"
        :label="
          t(
            selectedVideo
              ? 'online_karaoke.back_to_results'
              : 'online_karaoke.menu',
          )
        "
        @click="selectedVideo ? closePlayback() : goBack()"
      />
      <span>{{ t("online_karaoke.playback_hint") }}</span>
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
import KeyboardLabel from "src/commons/KeyboardLabel.vue";
import OnlineVideoPlayer from "./OnlineVideoPlayer.vue";
import { SettingsManager } from "src/cores/managers/settings_manager";
import {
  searchOnlineKaraoke,
  validateSearchSettings,
} from "src/cores/online_karaoke/youtube_search";
import { remoteKey } from "src/cores/utils/remote_key.js";
import { App } from "@capacitor/app";
import {
  Capacitor,
  CapacitorHttp,
  type PluginListenerHandle,
} from "@capacitor/core";

interface VideoResult {
  id: string;
  title: string;
  channel: string;
  duration: string;
  thumbnail: string;
  description: string;
  link: string;
}

const { t } = useI18n();
const router = useRouter();
const config = ref(
  SettingsManager.instance().getOnlineSearchSettings(),
);

const available = computed(() => {
  try {
    validateSearchSettings(config.value);
    return true;
  } catch {
    return false;
  }
});

const searchInput = ref<HTMLInputElement>();
const searchRoot = ref<HTMLElement>();
const editingSearch = ref(false);
const resultButtons = ref<HTMLButtonElement[]>([]);
const query = ref("");
const searchedQuery = ref("");
const videos = ref<VideoResult[]>([]);
const searched = ref(false);
const loading = ref(false);
const selectedVideo = ref<VideoResult | null>(null);
const error = ref("");
let alive = true;
let requestId = 0;
let searchController: AbortController | undefined;
let androidBackListener: PluginListenerHandle | undefined;
let consumedSelect = false;

function beginSearchEditing() {
  // A TV WebView needs a fresh editable focus to open its on-screen keyboard.
  if (
    searchInput.value?.readOnly &&
    document.activeElement === searchInput.value
  ) {
    searchInput.value.blur();
  }
  editingSearch.value = true;
  if (searchInput.value) {
    searchInput.value.readOnly = false;
    searchInput.value.focus();
  }
}

function finishSearchEditing() {
  editingSearch.value = false;
  if (searchInput.value) {
    searchInput.value.readOnly = true;
  }
}

function openSearchSettings() {
  router.push({
    path: "/",
    query: { settings: "open", settingsTab: "online" },
  });
}

function focusResult(index: number) {
  const target = resultButtons.value[index];
  target?.focus();
  target?.scrollIntoView({ block: "nearest" });
}

const onlineSearchFetcher: typeof fetch = async (
  input,
  init,
) => {
  const url =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.href
        : input.url;

  if (
    typeof window !== "undefined" &&
    typeof window.electronAPI?.fetchJson === "function"
  ) {
    const ignoreSsl =
      config.value.provider === "json" &&
      Boolean(config.value.ignoreSsl);
    const result = await window.electronAPI.fetchJson(url, {
      ignoreSsl,
    });

    return {
      ok: Boolean(result.ok),
      status: Number(result.status) || 0,
      async json() {
        return JSON.parse(result.text);
      },
    } as Response;
  }

  if (Capacitor.isNativePlatform()) {
    const response = await CapacitorHttp.get({
      url,
      headers: { Accept: "application/json" },
      connectTimeout: 20000,
      readTimeout: 20000,
    });

    return {
      ok: response.status >= 200 && response.status < 300,
      status: response.status,
      async json() {
        if (typeof response.data === "string") {
          return JSON.parse(response.data);
        }

        return response.data;
      },
    } as Response;
  }

  return globalThis.fetch(input, init);
};

async function search() {
  config.value =
    SettingsManager.instance().getOnlineSearchSettings();

  if (
    !available.value ||
    loading.value ||
    !query.value.trim()
  ) {
    return;
  }
  const request = ++requestId;
  const term = query.value.trim();
  finishSearchEditing();
  searchInput.value?.blur();
  searchController?.abort();
  searchController = new AbortController();
  loading.value = true;
  error.value = "";
  videos.value = [];
  searched.value = true;
  searchedQuery.value = term;

  try {
    const response = await searchOnlineKaraoke(
      config.value,
      term,
      {
        fetcher: onlineSearchFetcher,
        signal: searchController.signal,
      },
    );

    if (!alive || request !== requestId) {
      return;
    }

    videos.value = response.videos;
    loading.value = false;
    await nextTick();
    if (alive && request === requestId) {
      focusResult(0);
    }
  } catch (cause) {
    console.error("Online karaoke search failed:", cause);

    if (alive && request === requestId) {
      const code =
        cause instanceof Error ? cause.message : "";
      error.value = t(
        code === "API_QUOTA_EXCEEDED"
          ? "online_karaoke.quota_exceeded"
          : code === "API_KEY_REJECTED"
            ? "online_karaoke.key_rejected"
            : code === "INVALID_JSON" ||
                code === "INVALID_RESULTS"
              ? "online_karaoke.invalid_json"
              : code === "SEARCH_TIMEOUT"
                ? "online_karaoke.search_timeout"
                : "online_karaoke.search_failed",
      );
    }
  } finally {
    if (alive && request === requestId) {
      loading.value = false;
    }
  }
}

function play(video: VideoResult) {
  if (/^[a-zA-Z0-9_-]{11}$/.test(video.id)) {
    selectedVideo.value = video;
  }
}

async function closePlayback() {
  const id = selectedVideo.value?.id;
  selectedVideo.value = null;
  await nextTick();
  if (alive) {

    focusResult(
      Math.max(
        0,
        videos.value.findIndex((video) => video.id === id),
      ),
    );

  }
}

function goBack() {
  void router.push("/");
}

function focusControl(element?: HTMLElement | null) {
  element?.focus();
  element?.scrollIntoView({
    block: "nearest",
    inline: "nearest",
  });
}

function controls(selector: string) {

  return Array.from(
    searchRoot.value?.querySelectorAll<HTMLElement>(
      selector,
    ) ?? [],
  ).filter(
    (element) =>
      element.getClientRects().length > 0 &&
      !element.matches(':disabled, [aria-disabled="true"]'),
  );

}

function handleBack() {
  if (selectedVideo.value) {
    void closePlayback();
  } else if (editingSearch.value) {
    finishSearchEditing();
    searchInput.value?.blur();
    focusControl(searchInput.value);
  } else {
    goBack();
  }
}

function handleRemote(event: KeyboardEvent) {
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
  if (selectedVideo.value) {
    return;
  }
  const active =
    document.activeElement as HTMLElement | null;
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
        search();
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
      focusControl(searchInput.value);
    }
    return;
  }
  if (
    inSearch &&
    event.key.length === 1 &&
    !editingSearch.value
  ) {
    beginSearchEditing();
  }
  if (
    inSearch &&
    editingSearch.value &&
    ["ArrowLeft", "ArrowRight"].includes(key)
  ) {
    return;
  }
  if (key === "/" && !inSearch) {
    event.preventDefault();
    beginSearchEditing();
    return;
  }
  if (
    ![
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
    ].includes(key)
  ) {
    return;
  }
  event.preventDefault();
  event.stopImmediatePropagation();
  finishSearchEditing();

  const header = controls("header input, header button");
  const cards = controls(".video-card");
  const footer = controls(".online-hints button");
  const headerIndex = header.indexOf(active!);
  const cardIndex = cards.indexOf(active!);
  const footerIndex = footer.indexOf(active!);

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
      focusControl(cards[0] ?? footer[0]);
    }
    return;
  }
  if (cardIndex >= 0) {
    const grid = cards[cardIndex]?.parentElement;
    const columns = Math.max(
      1,
      grid
        ? getComputedStyle(grid).gridTemplateColumns.split(
            " ",
          ).length
        : 1,
    );
    if (key === "ArrowUp") {
      focusControl(
        cardIndex < columns
          ? searchInput.value
          : cards[cardIndex - columns],
      );
    } else if (key === "ArrowDown") {
      focusControl(cards[cardIndex + columns] ?? footer[0]);
    } else if (
      key === "ArrowLeft" &&
      cardIndex % columns > 0
    ) {
      focusControl(cards[cardIndex - 1]);
    } else if (
      key === "ArrowRight" &&
      cardIndex % columns < columns - 1
    ) {
      focusControl(
        cards[cardIndex + 1] ?? cards[cardIndex],
      );
    }
    return;
  }

  if (footerIndex >= 0) {
    if (key === "ArrowUp") {
      focusControl(cards.at(-1) ?? header[0]);
    } else if (
      key === "ArrowLeft" ||
      key === "ArrowRight"
    ) {
      focusControl(
        footer[
          (footerIndex +
            (key === "ArrowRight" ? 1 : -1) +
            footer.length) %
            footer.length
        ],
      );
    }
    return;
  }
  focusControl(searchInput.value);
}

function handleRemoteKeyUp(event: KeyboardEvent) {
  if (consumedSelect && remoteKey(event) === "Enter") {
    consumedSelect = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}

onMounted(() => {
  searchInput.value?.focus();
  window.addEventListener("keydown", handleRemote, true);
  window.addEventListener("keyup", handleRemoteKeyUp, true);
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
});

onBeforeUnmount(() => {
  searchController?.abort();
  void androidBackListener?.remove();
  alive = false;
  requestId++;
  window.removeEventListener("keydown", handleRemote, true);
  window.removeEventListener(
    "keyup",
    handleRemoteKeyUp,
    true,
  );
});
</script>

<style lang="scss" src="./OnlineKaraokeComp.scss"></style>
