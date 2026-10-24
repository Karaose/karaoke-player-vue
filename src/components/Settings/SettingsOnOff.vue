<template>
  <div class="settings-on-off" data-settings-choice role="group" tabindex="0"
    :aria-label="`${label}: ${t(modelValue ? 'settings.on' : 'settings.off')}`"
    @keydown.left.stop.prevent="emit('update:modelValue', false)"
    @keydown.right.stop.prevent="emit('update:modelValue', true)">
    <button type="button" tabindex="-1" :aria-label="`${label}: ${t('settings.off')}`"
      @click="emit('update:modelValue', false)"><q-icon name="chevron_left" /></button>
    <span>{{ t(modelValue ? 'settings.on' : 'settings.off') }}</span>
    <button type="button" tabindex="-1" :aria-label="`${label}: ${t('settings.on')}`"
      @click="emit('update:modelValue', true)"><q-icon name="chevron_right" /></button>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";

defineProps<{ modelValue: boolean; label: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();
const { t } = useI18n();
</script>

<style scoped>
.settings-on-off { display: inline-flex; align-items: center; gap: 8px; border: 1px solid #62656d; border-radius: 6px; padding: 2px; }
span { min-width: 5ch; text-align: center; font-weight: 600; }
button { border: 0; border-radius: 4px; background: #303239; color: inherit; font: inherit; font-size: 24px; padding: 4px; cursor: pointer; }
button:hover { background: #444750; }
</style>
