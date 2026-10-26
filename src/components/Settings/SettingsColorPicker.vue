<template>
  <div data-color-picker>
    <div class="setting-row">
      <p class="label">{{ label }}</p>
      <q-btn
        flat
        no-caps
        class="color-choice"
        :label="modelValue"
        :aria-label="label"
        :aria-expanded="expanded"
        @click="expanded = !expanded"
      >
        <span
          class="color-preview"
          :style="{ backgroundColor: modelValue }"
        ></span>
      </q-btn>
    </div>
    <div
      v-if="expanded"
      class="color-channels"
    >
      <div
        class="color-modes"
        role="group"
        :aria-label="t('settings.lyrics.color_mode')"
      >
        <q-btn
          no-caps
          :outline="mode !== 'rgb'"
          :aria-pressed="mode === 'rgb'"
          label="RGB"
          @click="mode = 'rgb'"
        />
        <q-btn
          no-caps
          :outline="mode !== 'hex'"
          :aria-pressed="mode === 'hex'"
          :label="t('settings.lyrics.custom_hex')"
          @click="mode = 'hex'"
        />
      </div>
      <template v-if="mode === 'rgb'">
        <div
          v-for="(channel, index) in channels"
          :key="channel"
          class="setting-row"
        >
          <span>{{ t(`settings.lyrics.${channel}`) }}</span>
          <SettingsNumber
            :model-value="values[index] ?? 0"
            :max="255"
            :label="`${label}: ${t(`settings.lyrics.${channel}`)}`"
            @update:model-value="
              updateChannel(index, $event)
            "
          />
        </div>
      </template>
      <div
        v-else
        class="hex-editor"
      >
        <label :for="inputId">{{
          t("settings.lyrics.custom_hex")
        }}</label>
        <div class="hex-entry">
          <input
            :id="inputId"
            v-model="hexDraft"
            data-hex-input
            maxlength="7"
            spellcheck="false"
            :aria-invalid="!validHex"
            :aria-describedby="`${inputId}-hint`"
            @keydown="handleHexKey"
          />
          <button
            type="button"
            @click="applyHex"
          >
            {{ t("settings.lyrics.apply") }}
          </button>
        </div>
        <p :id="`${inputId}-hint`">
          <KeyboardLabel
            :icons="[
              'keyboard_arrow_left',
              'keyboard_arrow_right',
              'keyboard_arrow_up',
              'keyboard_arrow_down',
            ]"
            :label="t('settings.lyrics.hex_hint')"
          />
        </p>
        <p
          v-if="!validHex"
          role="status"
        >
          {{ t("settings.lyrics.invalid_hex") }}
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useId, watch } from "vue";
import { useI18n } from "vue-i18n";
import SettingsNumber from "./SettingsNumber.vue";
import KeyboardLabel from "src/commons/KeyboardLabel.vue";

const props = defineProps<{
  modelValue: string;
  label: string;
}>();
const emit = defineEmits<{
  "update:modelValue": [value: string];
}>();
const { t } = useI18n();
const expanded = ref(false);
const mode = ref<"rgb" | "hex">("rgb");
const inputId = useId();
const hexDraft = ref(props.modelValue);

const validHex = computed(() =>
  /^#?(?:[\da-f]{3}|[\da-f]{6})$/i.test(hexDraft.value),
);

watch(
  () => props.modelValue,
  (value) => {
    hexDraft.value = value;
  },
);

function applyHex() {
  if (!validHex.value) {
    return;
  }
  let hex = hexDraft.value.replace("#", "").toLowerCase();
  if (hex.length === 3) {

    hex = hex
      .split("")
      .map((char) => char + char)
      .join("");

  }
  emit("update:modelValue", "#" + hex);
  hexDraft.value = "#" + hex;
}

function handleHexKey(event: KeyboardEvent) {
  const input = event.target as HTMLInputElement;
  if (event.key === "Enter") {
    event.preventDefault();
    applyHex();
    if (validHex.value) {
      (
        input.nextElementSibling as HTMLElement | null
      )?.focus();
    }
  } else if (
    event.key === "ArrowUp" ||
    event.key === "ArrowDown"
  ) {
    event.preventDefault();
    const position = Math.max(
      hexDraft.value.startsWith("#") ? 1 : 0,
      Math.min(
        input.selectionStart ?? 1,
        hexDraft.value.length - 1,
      ),
    );
    const digits = "0123456789abcdef";
    const current = digits.indexOf(
      hexDraft.value[position]?.toLowerCase() ?? "0",
    );
    const digit =
      digits[
        (Math.max(0, current) +
          (event.key === "ArrowUp" ? 1 : 15)) %
          16
      ];
    hexDraft.value =
      hexDraft.value.slice(0, position) +
      digit +
      hexDraft.value.slice(position + 1);
    input.value = hexDraft.value;
    input.setSelectionRange(position, position);
  }
}

const channels = ["red", "green", "blue"] as const;

const values = computed(() => {
  const hex = props.modelValue.replace("#", "");

  const normalized =
    hex.length === 3
      ? hex
          .split("")
          .map((char) => char + char)
          .join("")
      : hex;

  return [0, 2, 4].map(
    (offset) =>
      parseInt(normalized.slice(offset, offset + 2), 16) ||
      0,
  );

});

function updateChannel(index: number, value: number) {
  const next = [...values.value];
  next[index] = value;

  emit(
    "update:modelValue",
    "#" +
      next
        .map((channel) =>
          channel.toString(16).padStart(2, "0"),
        )
        .join(""),
  );

}
</script>

<style
  scoped
  lang="scss"
  src="./SettingsColorPicker.scss"
></style>
