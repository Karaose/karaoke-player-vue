<template>
  <div class="confirm-exit-overlay">
    <div
      ref="dialog"
      class="confirm-exit"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-exit-title"
    >
      <div class="confirm-exit-content">
        <p
          id="confirm-exit-title"
          class="subtitle"
        >
          {{ $t("quit_dialog.title") }}
        </p>
        <div class="confirm-exit-buttons">
          <button
            class="btn-option"
            @click="emit('confirm')"
          >
            {{ $t("quit_dialog.back_to_menu") }}
          </button>
          <button
            ref="cancelButton"
            class="btn-option"
            @click="emit('cancel')"
          >
            {{ $t("quit_dialog.cancel") }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import "./ConfirmExit.scss";
import { onMounted, onBeforeUnmount, ref } from "vue";
import { remoteKey } from "src/cores/utils/remote_key";
import KeyboardLabel from "src/commons/KeyboardLabel.vue";

const emit = defineEmits<{ confirm: []; cancel: [] }>();
const dialog = ref<HTMLElement>();
const cancelButton = ref<HTMLButtonElement>();
const previousFocus =
  document.activeElement as HTMLElement | null;
const consumedKeys = new Set<string>();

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
    const current = buttons.indexOf(
      document.activeElement as HTMLButtonElement,
    );
    const direction =
      key === "ArrowLeft" || key === "ArrowUp" ? -1 : 1;
    buttons[
      (current + direction + buttons.length) %
        buttons.length
    ]?.focus();
  } else if (!event.repeat) {
    if (key === "Escape" || key === "Backspace") {
      emit("cancel");
    } else {
      (dialog.value?.contains(document.activeElement)
        ? (document.activeElement as HTMLButtonElement)
        : cancelButton.value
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
  cancelButton.value?.focus();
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
