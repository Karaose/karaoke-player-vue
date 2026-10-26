<template>
  <div
    class="settings-number"
    data-settings-number
    role="spinbutton"
    tabindex="0"
    :aria-label="label"
    :aria-valuemin="min"
    :aria-valuemax="max"
    :aria-valuenow="modelValue"
    @keydown.left.stop.prevent="change(-1)"
    @keydown.right.stop.prevent="change(1)"
  >
    <button
      type="button"
      tabindex="-1"
      :aria-label="`${label}: −`"
      :aria-disabled="modelValue <= min"
      @click="change(-1)"
    >
      <q-icon name="chevron_left" />
    </button>
    <span>{{ modelValue }}{{ suffix }}</span>
    <button
      type="button"
      tabindex="-1"
      :aria-label="`${label}: +`"
      :aria-disabled="modelValue >= max"
      @click="change(1)"
    >
      <q-icon name="chevron_right" />
    </button>
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    modelValue: number;
    label: string;
    min?: number;
    max?: number;
    suffix?: string;
  }>(),
  { min: 0, max: 100, suffix: "" },
);
const emit = defineEmits<{
  "update:modelValue": [value: number];
}>();

function change(direction: number) {
  emit(
    "update:modelValue",
    Math.max(
      props.min,
      Math.min(props.max, props.modelValue + direction),
    ),
  );
}
</script>

<style
  scoped
  lang="scss"
  src="./SettingsNumber.scss"
></style>
