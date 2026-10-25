<template>
  <component :is="interactive() ? 'button' : 'span'" :type="interactive() ? 'button' : undefined" class="keyboard-label">
    <template v-if="icons?.length">
      <kbd v-for="keyIcon in icons" :key="keyIcon"><q-icon :name="keyIcon" /></kbd>
    </template>
    <kbd v-else><q-icon v-if="icon" :name="icon" /><template v-else>{{ keyLabel }}</template></kbd>
    <span><slot>{{ label }}</slot></span>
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
const interactive = () => !!(attrs.onClick || attrs.onTouchstart || attrs.onTouchend);
</script>

<style scoped lang="scss">
.keyboard-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: inherit;

  kbd {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 4px 8px;
    border: 1px solid #62656d;
    border-radius: 4px;
    background: #303239;
    color: #fff;
    font: inherit;
    font-weight: 600;
  }
}

button.keyboard-label {
  cursor: pointer;
  touch-action: manipulation;

  &:focus-visible {
    outline: 2px solid #d3f28a;
    outline-offset: 5px;
    border-radius: 4px;
  }
}
</style>
