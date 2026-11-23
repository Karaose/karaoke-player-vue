<template>
  <component
    :is="interactive() ? 'button' : 'span'"
    :type="interactive() ? 'button' : undefined"
    class="keyboard-label"
    :class="{ 'is-active': isAnyActive }"
    @pointerdown="onPointerDown"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @pointerleave="onPointerUp"
  >
    <template v-if="icons?.length">
      <kbd
        v-for="keyIcon in icons"
        :key="keyIcon"
        :class="{ 'is-active': isIconActive(keyIcon) }"
        ><q-icon :name="keyIcon"
      /></kbd>
    </template>
    <kbd
      v-else
      :class="{ 'is-active': isSingleActive }"
      ><q-icon
        v-if="icon"
        :name="icon"
      /><template v-else>{{ keyLabel }}</template></kbd
    >
    <span
      ><slot>{{ label }}</slot></span
    >
  </component>
</template>

<script setup lang="ts">
import { computed, ref, useAttrs } from "vue";
import {
  normalizeActiveKey,
  useActiveKeys,
} from "src/cores/utils/active_keys";

const props = defineProps<{
  keyLabel?: string;
  icon?: string;
  icons?: string[];
  label?: string;
  keys?: string[];
}>();

const ICON_KEY_MAP: Record<string, string[]> = {
  keyboard_arrow_up: ["arrowup"],
  keyboard_arrow_down: ["arrowdown"],
  keyboard_arrow_left: ["arrowleft"],
  keyboard_arrow_right: ["arrowright"],
  keyboard_return: ["enter"],
  arrow_back: ["escape", "backspace"],
};

const LABEL_KEY_MAP: Record<string, string[]> = {
  space: ["space"],
  esc: ["escape"],
  escape: ["escape"],
  ok: ["enter"],
  enter: ["enter"],
  "0-9": ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"],
};

// Native listeners fall through to the root, including click and touch events.
const attrs = useAttrs();
const activeKeys = useActiveKeys();
const pointerActive = ref(false);

const interactive = () =>
  !!(
    attrs.onClick ||
    attrs.onTouchstart ||
    attrs.onTouchend
  );

function matchesAny(candidates: string[]): boolean {
  for (const key of candidates) {
    if (activeKeys.value.has(key)) {
      return true;
    }
  }

  return false;
}

function keysForIcon(iconName?: string): string[] {
  if (!iconName) {
    return [];
  }

  return ICON_KEY_MAP[iconName] ?? [];
}

function keysForLabel(keyLabel?: string): string[] {
  if (!keyLabel) {
    return [];
  }

  const normalized = normalizeActiveKey(keyLabel.trim());

  if (LABEL_KEY_MAP[normalized]) {
    return LABEL_KEY_MAP[normalized];
  }

  return [normalized];
}

function isIconActive(iconName: string): boolean {
  if (pointerActive.value) {
    return true;
  }

  return matchesAny(keysForIcon(iconName));
}

const singleKeys = computed(() => {
  if (props.keys?.length) {
    return props.keys.map((key) => normalizeActiveKey(key));
  }

  if (props.icon) {
    return keysForIcon(props.icon);
  }

  return keysForLabel(props.keyLabel);
});

const isSingleActive = computed(
  () => pointerActive.value || matchesAny(singleKeys.value),
);

const isAnyActive = computed(() => {
  if (pointerActive.value) {
    return true;
  }

  if (props.icons?.length) {
    return props.icons.some((iconName) =>
      matchesAny(keysForIcon(iconName)),
    );
  }

  return matchesAny(singleKeys.value);
});

function onPointerDown() {
  if (interactive()) {
    pointerActive.value = true;
  }
}

function onPointerUp() {
  pointerActive.value = false;
}
</script>

<style
  scoped
  lang="scss"
  src="./KeyboardLabel.scss"
></style>
