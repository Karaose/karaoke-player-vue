<template>
  <div
    class="settings-on-off"
    data-settings-choice
    role="group"
    tabindex="0"
    :aria-label="`${label}: ${t(modelValue ? 'settings.on' : 'settings.off')}`"
    @keydown.left.stop.prevent="
      emit('update:modelValue', false)
    "
    @keydown.right.stop.prevent="
      emit('update:modelValue', true)
    "
  >
    <button
      type="button"
      tabindex="-1"
      :aria-label="`${label}: ${t('settings.off')}`"
      @click="emit('update:modelValue', false)"
    >
      <q-icon name="chevron_left" />
    </button>
    <span>{{
      t(modelValue ? "settings.on" : "settings.off")
    }}</span>
    <button
      type="button"
      tabindex="-1"
      :aria-label="`${label}: ${t('settings.on')}`"
      @click="emit('update:modelValue', true)"
    >
      <q-icon name="chevron_right" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";

defineProps<{ modelValue: boolean; label: string }>();
const emit = defineEmits<{
  "update:modelValue": [value: boolean];
}>();
const { t } = useI18n();
</script>

<style
  scoped
  lang="scss"
  src="./SettingsOnOff.scss"
></style>
