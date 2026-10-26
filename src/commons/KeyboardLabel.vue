<template>
  <component
    :is="interactive() ? 'button' : 'span'"
    :type="interactive() ? 'button' : undefined"
    class="keyboard-label"
  >
    <template v-if="icons?.length">
      <kbd
        v-for="keyIcon in icons"
        :key="keyIcon"
        ><q-icon :name="keyIcon"
      /></kbd>
    </template>
    <kbd v-else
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
import { useAttrs } from "vue";

defineProps<{
  keyLabel?: string;
  icon?: string;
  icons?: string[];
  label?: string;
}>();

// Native listeners fall through to the root, including click and touch events.
const attrs = useAttrs();

const interactive = () =>
  !!(
    attrs.onClick ||
    attrs.onTouchstart ||
    attrs.onTouchend
  );
</script>

<style
  scoped
  lang="scss"
  src="./KeyboardLabel.scss"
></style>
