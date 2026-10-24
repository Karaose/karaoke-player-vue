<template>
  <div class="settings-number" data-settings-number role="spinbutton" tabindex="0"
    :aria-label="label" :aria-valuemin="min" :aria-valuemax="max" :aria-valuenow="modelValue"
    @keydown.left.stop.prevent="change(-1)" @keydown.right.stop.prevent="change(1)">
    <button type="button" tabindex="-1" :aria-label="`${label}: −`" :aria-disabled="modelValue <= min" @click="change(-1)">
      <q-icon name="chevron_left" />
    </button>
    <span>{{ modelValue }}{{ suffix }}</span>
    <button type="button" tabindex="-1" :aria-label="`${label}: +`" :aria-disabled="modelValue >= max" @click="change(1)">
      <q-icon name="chevron_right" />
    </button>
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(defineProps<{
  modelValue: number;
  label: string;
  min?: number;
  max?: number;
  suffix?: string;
}>(), { min: 0, max: 100, suffix: '' });
const emit = defineEmits<{ 'update:modelValue': [value: number] }>();
function change(direction: number) {
  emit('update:modelValue', Math.max(props.min, Math.min(props.max, props.modelValue + direction)));
}
</script>

<style scoped>
.settings-number { display: inline-flex; align-items: center; gap: 8px; border: 1px solid #62656d; border-radius: 6px; padding: 2px; }
.settings-number > span { min-width: 4ch; text-align: center; font-variant-numeric: tabular-nums; }
button { border: 0; border-radius: 4px; background: #303239; color: inherit; font: inherit; font-size: 24px; padding: 4px; cursor: pointer; }
button:hover { background: #444750; }
button[aria-disabled="true"] { opacity: .4; }
</style>
