<template>
  <div class="translation-dialog-overlay">
    <div
      ref="dialog"
      class="translation-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="translation-dialog-title"
    >
      <div class="translation-dialog-content">
        <p
          id="translation-dialog-title"
          class="subtitle"
        >
          {{ $t("player.translation_dialog.title") }}
        </p>
        <p
          v-if="songTitle"
          class="song-name"
        >
          {{ songTitle }}
        </p>
        <div class="translation-dialog-buttons">
          <button
            v-for="lang in languages"
            :key="lang"
            class="btn-option"
            @click="emit('select', lang)"
          >
            <span class="lang-badge">
              {{ lang.toUpperCase() }}
            </span>
            <span class="lang-label">
              {{ formatLanguageLabel(lang) }}
            </span>
          </button>
          <button
            class="btn-option btn-none"
            @click="emit('select', null)"
          >
            {{ $t("player.translation_dialog.none") }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import "./PlayerTranslationDialog.scss";
import { onMounted, onBeforeUnmount, ref } from "vue";
import { remoteKey } from "src/cores/utils/remote_key";

const LANGUAGE_LABELS: Record<string, string> = {
  en: "English",
  vi: "Tiếng Việt",
  ja: "日本語",
  ko: "한국어",
  zh: "中文",
};

const props = defineProps<{
  songTitle: string;
  languages: string[];
}>();

const emit = defineEmits<{
  select: [lang: string | null];
}>();

const dialog = ref<HTMLElement>();
const previousFocus =
  document.activeElement as HTMLElement | null;
const consumedKeys = new Set<string>();

function formatLanguageLabel(lang: string): string {
  const key = lang.toLowerCase();

  return LANGUAGE_LABELS[key] ?? lang.toUpperCase();
}

function handleKeyDown(event: KeyboardEvent) {
  const key = remoteKey(event);

  if (key === "Tab") {
    return;
  }

  const arrows = [
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "ArrowDown",
  ];

  if (
    ![...arrows, "Enter", "Escape", "Backspace"].includes(
      key,
    )
  ) {
    return;
  }

  event.preventDefault();
  event.stopImmediatePropagation();
  consumedKeys.add(
    event.code || event.key || String(event.keyCode),
  );

  if (arrows.includes(key)) {
    const buttons = Array.from(
      dialog.value?.querySelectorAll<HTMLButtonElement>(
        "button",
      ) ?? [],
    );

    if (buttons.length === 0) {
      return;
    }

    const current = buttons.indexOf(
      document.activeElement as HTMLButtonElement,
    );
    const direction =
      key === "ArrowLeft" || key === "ArrowUp" ? -1 : 1;
    const nextIndex =
      current === -1
        ? 0
        : (current + direction + buttons.length) %
          buttons.length;

    buttons[nextIndex]?.focus();
  } else if (!event.repeat) {
    if (key === "Escape" || key === "Backspace") {
      emit("select", null);
    } else {
      const firstButton =
        dialog.value?.querySelector<HTMLButtonElement>(
          "button",
        );

      (dialog.value?.contains(document.activeElement)
        ? (document.activeElement as HTMLButtonElement)
        : firstButton
      )?.click();
    }
  }
}

function handleKeyUp(event: KeyboardEvent) {
  if (
    consumedKeys.delete(
      event.code || event.key || String(event.keyCode),
    )
  ) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}

onMounted(() => {
  const firstButton =
    dialog.value?.querySelector<HTMLButtonElement>(
      "button",
    );

  firstButton?.focus();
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

  if (previousFocus?.isConnected) {
    previousFocus.focus();
  }
});
</script>
