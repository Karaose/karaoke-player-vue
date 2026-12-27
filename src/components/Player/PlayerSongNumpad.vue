<template>
  <Teleport
    to="body"
    :disabled="embedded"
  >
    <div
      :class="
        embedded
          ? 'player-song-numpad-embedded'
          : 'player-song-numpad-backdrop'
      "
      @click="!embedded && handleCancel()"
    >
      <div
        ref="dialog"
        class="player-song-numpad"
        :class="{ 'player-song-numpad--embedded': embedded }"
        role="dialog"
        :aria-modal="!embedded"
        :aria-label="t('player.numpad.title')"
        @click.stop
      >
        <div
          v-if="!embedded"
          class="numpad-header"
        >
          <span class="numpad-title">
            {{ t("player.numpad.title") }}
          </span>
          <span
            v-if="songTitle"
            class="numpad-matched-song"
          >
            {{ songTitle }}
          </span>
        </div>

        <div class="numpad-grid">
          <button
            v-for="item in gridButtons"
            :key="item.id"
            :data-numpad-id="item.id"
            type="button"
            class="numpad-btn"
            :class="{
              'numpad-btn--flash': flashingKeys[item.id],
              'numpad-btn--action': item.kind !== 'digit',
              'numpad-btn--cancel': item.id === 'cancel',
              'numpad-btn--confirm': item.id === 'confirm',
            }"
            :aria-label="item.ariaLabel"
            @click="handleButtonPress(item)"
          >
            <q-icon
              v-if="item.icon"
              :name="item.icon"
              class="numpad-btn-icon"
            />
            <span
              v-if="item.label"
              class="numpad-btn-label"
            >
              {{ item.label }}
            </span>
          </button>
        </div>

        <footer class="numpad-hints">
          <KeyboardLabel
            :icons="[
              'keyboard_arrow_up',
              'keyboard_arrow_down',
              'keyboard_arrow_left',
              'keyboard_arrow_right',
            ]"
            :label="t('settings.remote.navigate')"
          />
          <KeyboardLabel
            icon="keyboard_return"
            :label="t('player.numpad.press')"
          />
          <KeyboardLabel
            icon="arrow_back"
            :label="t('player.numpad.cancel')"
          />
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import "./PlayerSongNumpad.scss";
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
} from "vue";
import { useI18n } from "vue-i18n";
import KeyboardLabel from "src/commons/KeyboardLabel.vue";
import { remoteKey } from "src/cores/utils/remote_key";

interface NumpadButtonItem {
  id: string;
  kind: "digit" | "delete" | "confirm" | "cancel";
  label?: string;
  icon?: string;
  ariaLabel: string;
  row: number;
  col: number;
}

const FLASH_DURATION_MS = 360;

withDefaults(
  defineProps<{
    songTitle: string;
    embedded?: boolean;
  }>(),
  { embedded: false },
);

const emit = defineEmits<{
  digit: [value: string];
  delete: [];
  confirm: [];
  cancel: [];
}>();

const { t } = useI18n();
const dialog = ref<HTMLElement>();
const flashingKeys = ref<Record<string, boolean>>({});
const previousFocus =
  document.activeElement as HTMLElement | null;

const consumedKeys = new Set<string>();
const flashTimers = new Map<string, number>();

const gridButtons = computed<NumpadButtonItem[]>(() => [
  {
    id: "1",
    kind: "digit",
    label: "1",
    ariaLabel: "1",
    row: 0,
    col: 0,
  },
  {
    id: "2",
    kind: "digit",
    label: "2",
    ariaLabel: "2",
    row: 0,
    col: 1,
  },
  {
    id: "3",
    kind: "digit",
    label: "3",
    ariaLabel: "3",
    row: 0,
    col: 2,
  },
  {
    id: "4",
    kind: "digit",
    label: "4",
    ariaLabel: "4",
    row: 1,
    col: 0,
  },
  {
    id: "5",
    kind: "digit",
    label: "5",
    ariaLabel: "5",
    row: 1,
    col: 1,
  },
  {
    id: "6",
    kind: "digit",
    label: "6",
    ariaLabel: "6",
    row: 1,
    col: 2,
  },
  {
    id: "7",
    kind: "digit",
    label: "7",
    ariaLabel: "7",
    row: 2,
    col: 0,
  },
  {
    id: "8",
    kind: "digit",
    label: "8",
    ariaLabel: "8",
    row: 2,
    col: 1,
  },
  {
    id: "9",
    kind: "digit",
    label: "9",
    ariaLabel: "9",
    row: 2,
    col: 2,
  },
  {
    id: "delete",
    kind: "delete",
    icon: "backspace",
    label: t("player.numpad.delete"),
    ariaLabel: t("player.numpad.delete"),
    row: 3,
    col: 0,
  },
  {
    id: "0",
    kind: "digit",
    label: "0",
    ariaLabel: "0",
    row: 3,
    col: 1,
  },
  {
    id: "confirm",
    kind: "confirm",
    icon: "keyboard_return",
    label: t("player.numpad.ok"),
    ariaLabel: t("player.shortcuts.queue_song"),
    row: 3,
    col: 2,
  },
  {
    id: "cancel",
    kind: "cancel",
    icon: "arrow_back",
    label: t("player.numpad.cancel"),
    ariaLabel: t("player.numpad.cancel"),
    row: 4,
    col: 1,
  },
]);

let lastGridCol = 1;

function triggerButtonFlash(id: string) {
  const existingTimer = flashTimers.get(id);

  if (existingTimer !== undefined) {
    window.clearTimeout(existingTimer);
    flashTimers.delete(id);
  }

  if (flashingKeys.value[id]) {
    flashingKeys.value = {
      ...flashingKeys.value,
      [id]: false,
    };

    requestAnimationFrame(() => {
      flashingKeys.value = {
        ...flashingKeys.value,
        [id]: true,
      };
    });
  } else {
    flashingKeys.value = {
      ...flashingKeys.value,
      [id]: true,
    };
  }

  const timer = window.setTimeout(() => {
    flashingKeys.value = {
      ...flashingKeys.value,
      [id]: false,
    };
    flashTimers.delete(id);
  }, FLASH_DURATION_MS);

  flashTimers.set(id, timer);
}

function focusButtonById(id: string) {
  const button =
    dialog.value?.querySelector<HTMLButtonElement>(
      `button[data-numpad-id="${id}"]`,
    );

  button?.focus();
}

function handleCancel() {
  emit("cancel");
}

function handleButtonPress(item: NumpadButtonItem) {
  triggerButtonFlash(item.id);

  if (item.kind === "digit") {
    emit("digit", item.id);
  } else if (item.kind === "delete") {
    emit("delete");
  } else if (item.kind === "confirm") {
    emit("confirm");
  } else {
    handleCancel();
  }
}

function moveFocus(key: string) {
  const focused =
    document.activeElement as HTMLButtonElement | null;
  const activeId = focused?.dataset.numpadId;
  const current = gridButtons.value.find(
    (item) => item.id === activeId,
  );

  if (!current) {
    focusButtonById("1");
    return;
  }

  if (current.row < 4) {
    lastGridCol = current.col;
  }

  let targetRow = current.row;
  let targetCol = current.col;

  if (key === "ArrowLeft") {
    if (current.row < 4) {
      targetCol = (current.col + 2) % 3;
      lastGridCol = targetCol;
    }
  } else if (key === "ArrowRight") {
    if (current.row < 4) {
      targetCol = (current.col + 1) % 3;
      lastGridCol = targetCol;
    }
  } else if (key === "ArrowUp") {
    if (current.row === 0) {
      targetRow = 4;
      targetCol = 1;
    } else if (current.row === 4) {
      targetRow = 3;
      targetCol = lastGridCol;
    } else {
      targetRow = current.row - 1;
    }
  } else if (key === "ArrowDown") {
    if (current.row === 3) {
      targetRow = 4;
      targetCol = 1;
    } else if (current.row === 4) {
      targetRow = 0;
      targetCol = lastGridCol;
    } else {
      targetRow = current.row + 1;
    }
  }

  const next = gridButtons.value.find(
    (item) =>
      item.row === targetRow && item.col === targetCol,
  );

  if (next) {
    focusButtonById(next.id);
  }
}

function handleKeyDown(event: KeyboardEvent) {
  const key = remoteKey(event);

  if (
    key === "Tab" ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey
  ) {
    return;
  }

  const arrows = [
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "ArrowDown",
  ];
  const isDigit = /^[0-9]$/.test(event.key);

  if (
    !arrows.includes(key) &&
    key !== "Enter" &&
    key !== "Escape" &&
    key !== "Backspace" &&
    !isDigit
  ) {
    return;
  }

  event.preventDefault();
  event.stopImmediatePropagation();
  consumedKeys.add(
    event.code || event.key || String(event.keyCode),
  );

  if (arrows.includes(key)) {
    moveFocus(key);
    return;
  }

  if (event.repeat) {
    return;
  }

  if (key === "Escape") {
    handleCancel();
    return;
  }

  if (key === "Backspace") {
    const deleteItem = gridButtons.value.find(
      (item) => item.id === "delete",
    );

    if (deleteItem) {
      handleButtonPress(deleteItem);
    }

    return;
  }

  if (isDigit) {
    const digitItem = gridButtons.value.find(
      (item) => item.id === event.key,
    );

    if (digitItem) {
      focusButtonById(digitItem.id);
      handleButtonPress(digitItem);
    }

    return;
  }

  const focused =
    document.activeElement as HTMLButtonElement | null;
  const activeId = focused?.dataset.numpadId;
  const activeItem = gridButtons.value.find(
    (item) => item.id === activeId,
  );

  if (activeItem) {
    handleButtonPress(activeItem);
  } else {
    focusButtonById("1");
  }
}

function handleKeyUp(event: KeyboardEvent) {
  const keyToken =
    event.code || event.key || String(event.keyCode);

  if (consumedKeys.delete(keyToken)) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}

onMounted(() => {
  void nextTick(() => {
    focusButtonById("1");
  });
  window.addEventListener("keydown", handleKeyDown, true);
  window.addEventListener("keyup", handleKeyUp, true);
});

onBeforeUnmount(() => {
  window.removeEventListener(
    "keydown",
    handleKeyDown,
    true,
  );
  window.removeEventListener("keyup", handleKeyUp, true);

  for (const timer of flashTimers.values()) {
    window.clearTimeout(timer);
  }

  flashTimers.clear();

  if (previousFocus?.isConnected) {
    previousFocus.focus();
  }
});
</script>
