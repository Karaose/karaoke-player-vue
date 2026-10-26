<template>
  <div class="player-song-finder">
    <div
      v-if="open"
      class="song-finder-backdrop"
      @click="handleClose"
    ></div>
    <div
      v-if="open"
      ref="dialog"
      class="song-finder-dialog"
      role="dialog"
      aria-modal="true"
      :aria-label="t('player.shortcuts.find_song')"
    >
      <div class="dialog-content">
        <div class="search-container">
          <input
            ref="searchInput"
            v-model="searchTerm"
            :placeholder="t('player.finder.search')"
            :aria-label="t('player.finder.search')"
            class="search-field"
            @input="editingSearch = true"
          />
          <button
            @click="applySearch"
            class="btn-search"
            :aria-label="t('player.finder.search')"
          >
            <span class="search-icon">
              <q-icon name="search" />
            </span>
          </button>
        </div>

        <div class="song-table-container">
          <table class="song-table">
            <thead>
              <tr>
                <th
                  v-for="col in columns"
                  :key="col.name"
                  :style="col.style"
                >
                  {{ col.label }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="song in paginatedSongs"
                :key="song.getNumber()"
              >
                <td>{{ song.getNumber() }}</td>
                <td>{{ song.getTitle() }}</td>
                <td>{{ song.getArtist() }}</td>
                <td class="action-cell">
                  <button
                    @click="handleAddToQueue(song as Song)"
                    class="btn-add"
                    :aria-label="
                      t('player.finder.queue', {
                        title: song.getTitle(),
                      })
                    "
                  >
                    <span class="add-icon">+</span>
                  </button>
                </td>
              </tr>
              <tr v-if="paginatedSongs.length === 0">
                <td
                  :colspan="columns.length"
                  class="no-data"
                >
                  No songs found
                  <span v-if="appliedSearchTerm"
                    >matching "{{
                      appliedSearchTerm
                    }}"</span
                  >
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="pagination-container">
          <button
            @click="handlePrevPage"
            :disabled="currentPage === 1"
            class="pagination-btn"
          >
            Previous
          </button>
          <span class="pagination-info"
            >Page {{ currentPage }} of
            {{ Math.max(1, totalPages) }}</span
          >
          <button
            @click="handleNextPage"
            :disabled="
              currentPage === totalPages || totalPages === 0
            "
            class="pagination-btn"
          >
            Next
          </button>
        </div>
      </div>
      <footer class="song-finder-hints">
        <KeyboardLabel
          :icons="[
            'keyboard_arrow_up',
            'keyboard_arrow_down',
          ]"
          :label="t('player.finder.browse')"
        />
        <KeyboardLabel
          :icons="[
            'keyboard_arrow_left',
            'keyboard_arrow_right',
          ]"
          :label="t('player.finder.pages')"
        />
        <KeyboardLabel
          icon="keyboard_return"
          :label="t('player.finder.select')"
        />
        <KeyboardLabel
          icon="arrow_back"
          :label="t('settings.remote.back')"
          @click="handleClose"
        />
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  ref,
  computed,
  onMounted,
  onBeforeUnmount,
  nextTick,
} from "vue";
import { useI18n } from "vue-i18n";
import KeyboardLabel from "src/commons/KeyboardLabel.vue";
import { remoteKey } from "src/cores/utils/remote_key";
import { Player } from "src/cores/player/init";
import { Song } from "src/cores/player/obj/song";
import "./PlayerSongFinder.scss";

const emit = defineEmits(["close"]);
const { t } = useI18n();
const dialog = ref<HTMLElement>();
const searchInput = ref<HTMLInputElement>();
const queueStatus = ref("");
const editingSearch = ref(false);
const previousFocus =
  document.activeElement as HTMLElement | null;
const consumedKeys = new Set<string>();

const rowButtons = () =>
  Array.from(
    dialog.value?.querySelectorAll<HTMLButtonElement>(
      ".btn-add",
    ) ?? [],
  );

function focusControl(element?: HTMLElement | null) {
  element?.focus();
  element?.scrollIntoView({ block: "nearest" });
}

async function focusRow(index = 0) {
  await nextTick();
  const rows = rowButtons();
  focusControl(
    rows[Math.min(Math.max(index, 0), rows.length - 1)] ??
      searchInput.value,
  );
}

function handleRemote(event: KeyboardEvent) {
  const key = remoteKey(event);
  if (
    key === "Tab" ||
    event.isComposing ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey
  ) {
    return;
  }
  const focused =
    document.activeElement as HTMLElement | null;
  if (
    focused === searchInput.value &&
    ["ArrowLeft", "ArrowRight", "Backspace"].includes(key)
  ) {
    return;
  }
  if (
    ![
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "Enter",
      "Escape",
      "Backspace",
    ].includes(key)
  ) {
    return;
  }
  event.preventDefault();
  event.stopImmediatePropagation();
  consumedKeys.add(
    event.code || event.key || String(event.keyCode),
  );
  if (key === "Escape" || key === "Backspace") {
    if (!event.repeat) {
      handleClose();
    }
    return;
  }
  if (key === "Enter") {
    if (event.repeat) {
      return;
    }
    if (focused === searchInput.value) {
      if (editingSearch.value) {
        applySearch();
      } else {
        editingSearch.value = true;
        searchInput.value?.focus();
        searchInput.value?.click();
      }
    } else if (focused && dialog.value?.contains(focused)) {
      focused.click();
    } else {
      focusRow();
    }
    return;
  }
  const rows = rowButtons();
  const row = rows.indexOf(focused as HTMLButtonElement);
  const header = Array.from(
    dialog.value?.querySelectorAll<HTMLElement>(
      ".search-field, .btn-search",
    ) ?? [],
  );
  const pages = Array.from(
    dialog.value?.querySelectorAll<HTMLButtonElement>(
      ".pagination-btn:not(:disabled)",
    ) ?? [],
  );
  if (row >= 0) {
    if (key === "ArrowUp") {
      focusControl(rows[row - 1] ?? searchInput.value);
    } else if (key === "ArrowDown") {
      focusControl(rows[row + 1] ?? pages[0] ?? header[0]);
    } else {
      const nextPage =
        currentPage.value + (key === "ArrowRight" ? 1 : -1);
      if (nextPage >= 1 && nextPage <= totalPages.value) {
        currentPage.value = nextPage;
        focusRow(row);
      }
    }
  } else if (header.includes(focused!)) {
    const index = header.indexOf(focused!);

    if (key === "ArrowDown") {
      focusControl(rows[0] ?? pages[0] ?? header[0]);
    } else if (key === "ArrowUp") {
      focusControl(header[0]);
    } else {
      focusControl(
        header[
          (index +
            (key === "ArrowRight" ? 1 : -1) +
            header.length) %
            header.length
        ],
      );
    }
  } else if (key === "ArrowUp") {
    focusControl(rows.at(-1) ?? searchInput.value);
  } else if (key === "ArrowDown") {
    focusControl(searchInput.value);
  } else if (pages.includes(focused as HTMLButtonElement)) {
    const index = pages.indexOf(
      focused as HTMLButtonElement,
    );
    focusControl(
      pages[
        (index +
          (key === "ArrowRight" ? 1 : -1) +
          pages.length) %
          pages.length
      ],
    );
  } else {
    focusRow();
  }
}

function handleRemoteKeyUp(event: KeyboardEvent) {
  if (
    consumedKeys.delete(
      event.code || event.key || String(event.keyCode),
    )
  ) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}

const open = ref<boolean>(true);
const songs = ref<Song[]>([]);
const searchTerm = ref("");
const appliedSearchTerm = ref("");
const currentPage = ref(1);
const entriesPerPage = 50;
const midiPlayer = Player.instance();

const columns = [
  {
    name: "number",
    label: "Number",
    field: "number",
    align: "left",
    style: "width: 15%",
  },
  {
    name: "title",
    label: "Title",
    field: "title",
    align: "left",
    style: "width: 45%",
  },
  {
    name: "artist",
    label: "Artist",
    field: "artist",
    align: "left",
    style: "width: 30%",
  },
  {
    name: "action",
    label: "Action",
    field: "",
    align: "center",
  },
];

onMounted(() => {
  songs.value = midiPlayer.getLoadedSongs();
  focusRow();
  window.addEventListener("keydown", handleRemote, true);
  window.addEventListener("keyup", handleRemoteKeyUp, true);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleRemote, true);
  window.removeEventListener(
    "keyup",
    handleRemoteKeyUp,
    true,
  );
  if (previousFocus?.isConnected) {
    previousFocus.focus();
  }
});

const handleClose = () => {
  open.value = false;
  emit("close");
};

const applySearch = () => {
  editingSearch.value = false;
  appliedSearchTerm.value = searchTerm.value;
  currentPage.value = 1;
  focusRow();
};

const handleAddToQueue = (song: Song) => {
  midiPlayer.addSongToQueue(song, true);
  queueStatus.value = t("player.finder.queued", {
    title: song.getTitle(),
  });
};

const filteredSongs = computed(() => {
  if (!appliedSearchTerm.value) {
    return songs.value;
  }

  const normalizedSearch =
    appliedSearchTerm.value.toLowerCase();

  return songs.value.filter((song: Song) => {
    return (
      song
        .getTitleTranslit()
        ?.toLowerCase()
        .includes(normalizedSearch) ||
      song
        .getTitle()
        .toLowerCase()
        .includes(normalizedSearch) ||
      song
        .getArtist()
        .toLowerCase()
        .includes(normalizedSearch) ||
      song
        .getNumber()
        .toLowerCase()
        .includes(normalizedSearch)
    );
  });

});

const totalPages = computed(() => {
  return Math.ceil(
    filteredSongs.value.length / entriesPerPage,
  );
});

const paginatedSongs = computed(() => {
  const startIndex =
    (currentPage.value - 1) * entriesPerPage;
  const endIndex = startIndex + entriesPerPage;
  return filteredSongs.value.slice(startIndex, endIndex);
});

const handleNextPage = () => {
  if (currentPage.value < totalPages.value) {
    currentPage.value++;
    focusRow();
  }
};

const handlePrevPage = () => {
  if (currentPage.value > 1) {
    currentPage.value--;
    focusRow();
  }
};
</script>
