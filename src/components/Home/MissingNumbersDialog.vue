<template>
  <q-dialog
    v-model="open"
    :persistent="assigning"
    :no-esc-dismiss="assigning"
    :no-backdrop-dismiss="assigning"
    @hide="emit('closed')"
  >
    <q-card
      dark
      class="missing-numbers-dialog"
      aria-labelledby="missing-numbers-title"
    >
      <q-card-section class="missing-numbers-heading">
        <q-icon
          name="confirmation_number"
          color="warning"
          size="22px"
        />
        <div
          id="missing-numbers-title"
          class="text-h6"
        >
          {{ t("missing_numbers_dialog.title") }}
        </div>
      </q-card-section>

      <q-card-section class="missing-numbers-body">
        <p class="missing-numbers-summary">
          {{
            t("missing_numbers_dialog.summary", {
              total: allSongs.length,
              valid: validSongs.length,
            })
          }}
        </p>

        <div
          ref="listRef"
          class="missing-numbers-list"
          role="list"
        >
          <template v-if="validSongs.length > 0">
            <div class="missing-numbers-category">
              <span>{{ t("missing_numbers_dialog.category_missing_number") }}</span>
              <span class="category-count">{{ validSongs.length }}</span>
            </div>

            <div
              v-for="(item, index) in validSongs"
              :key="item.configPath"
              class="missing-numbers-row"
              :class="{
                'is-focused': focusedArea === 'list' && listIndex === index,
                'has-error': Boolean(rowError(item)),
              }"
              role="listitem"
              @click="selectListRow(index)"
            >
              <div class="row-info">
                <span class="row-title">{{ item.title }}</span>
                <span class="row-meta">
                  {{ item.artist || item.folderName }}
                  <template v-if="rowError(item)">
                    {{ rowError(item) }}
                  </template>
                </span>
              </div>

              <div class="row-input-wrap">
                <input
                  :ref="(el) => setInputRef(index, el)"
                  :value="assignedValues[item.configPath] ?? ''"
                  type="text"
                  inputmode="numeric"
                  maxlength="10"
                  class="row-number-input"
                  :placeholder="t('missing_numbers_dialog.placeholder')"
                  :aria-label="item.title"
                  @focus="selectListRow(index)"
                  @input="onNumberInput(item.configPath, $event)"
                />
              </div>
            </div>
          </template>

          <template v-if="invalidSongs.length > 0">
            <div class="missing-numbers-category is-corrupt">
              <span>{{ t("missing_numbers_dialog.category_corrupt") }}</span>
              <span class="category-count">{{ invalidSongs.length }}</span>
            </div>

            <div
              v-for="(item, idx) in invalidSongs"
              :key="item.configPath"
              class="missing-numbers-row is-invalid"
              :class="{
                'is-focused':
                  focusedArea === 'list' &&
                  listIndex === validSongs.length + idx,
              }"
              role="listitem"
              @click="selectListRow(validSongs.length + idx)"
            >
              <div class="row-info">
                <span class="row-title">{{ item.title }}</span>
                <span class="row-meta">
                  {{ item.artist || item.folderName }}
                </span>
              </div>

              <span class="row-badge is-skip">
                {{
                  t(
                    `missing_numbers_dialog.reasons.${item.reason || "invalid_config"}`,
                  )
                }}
              </span>
            </div>
          </template>
        </div>

        <p
          v-if="errorMessage"
          class="missing-numbers-error"
          role="alert"
        >
          {{ errorMessage }}
        </p>
      </q-card-section>

      <q-card-actions
        align="right"
        class="missing-numbers-actions"
      >
        <q-btn
          v-for="(action, idx) in actions"
          :key="action.id"
          :ref="(el) => setActionBtnRef(idx, el)"
          no-caps
          unelevated
          :loading="assigning && action.id === 'assign'"
          :disable="assigning || action.disabled"
          class="missing-numbers-action-btn"
          :class="{
            'is-remote-focused':
              focusedArea === 'actions' && actionIndex === idx,
          }"
          :label="action.label"
          @click="runAction(action.id)"
          @mouseover="hoverAction(idx)"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import "./MissingNumbersDialog.scss";
import {
  computed,
  nextTick,
  onBeforeUnmount,
  ref,
  watch,
  type ComponentPublicInstance,
} from "vue";
import { useI18n } from "vue-i18n";
import { remoteKey } from "src/cores/utils/remote_key";
import {
  assignSongNumbers,
  type MissingNumberSong,
} from "src/cores/player/missingNumbers";

type ActionId = "assign" | "skip" | "cancel";

const open = defineModel<boolean>({ required: true });
const props = defineProps<{
  validSongs: MissingNumberSong[];
  invalidSongs: MissingNumberSong[];
  existingNumbers: number[];
}>();
const emit = defineEmits<{
  proceed: [];
  closed: [];
}>();

const { t } = useI18n();
const listRef = ref<HTMLDivElement>();
const inputRefs = new Map<number, HTMLInputElement>();
const actionBtnRefs = new Map<number, HTMLElement>();
const assignedValues = ref<Record<string, string>>({});
const focusedArea = ref<"list" | "actions">("actions");
const listIndex = ref(0);
const actionIndex = ref(0);
const assigning = ref(false);
const errorMessage = ref("");

const allSongs = computed(() => [
  ...props.validSongs,
  ...props.invalidSongs,
]);

const existingNumberSet = computed(() => {
  return new Set(props.existingNumbers);
});

const duplicateEnteredSet = computed(() => {
  const counts = new Map<number, number>();

  for (const item of props.validSongs) {
    const raw = (assignedValues.value[item.configPath] ?? "").trim();

    if (/^\d{1,10}$/.test(raw)) {
      const parsed = Number.parseInt(raw, 10);
      counts.set(parsed, (counts.get(parsed) ?? 0) + 1);
    }
  }

  const dups = new Set<number>();

  for (const [num, count] of counts.entries()) {
    if (count > 1) {
      dups.add(num);
    }
  }

  return dups;
});

function rowError(item: MissingNumberSong): string {
  if (!item.valid) {
    return "";
  }

  const raw = (assignedValues.value[item.configPath] ?? "").trim();

  if (!raw) {
    return "";
  }

  if (!/^\d{1,10}$/.test(raw)) {
    return t("missing_numbers_dialog.invalid_number");
  }

  const parsed = Number.parseInt(raw, 10);

  if (existingNumberSet.value.has(parsed)) {
    return t("missing_numbers_dialog.number_in_use");
  }

  if (duplicateEnteredSet.value.has(parsed)) {
    return t("missing_numbers_dialog.duplicate_number");
  }

  return "";
}

const hasAnyRowError = computed(() => {
  return props.validSongs.some((item) => Boolean(rowError(item)));
});

const assignedCount = computed(() => {
  return props.validSongs.filter((item) => {
    const raw = (assignedValues.value[item.configPath] ?? "").trim();

    return /^\d{1,10}$/.test(raw) && !rowError(item);
  }).length;
});

const actions = computed(() => {
  const list: {
    id: ActionId;
    label: string;
    color: string;
    disabled: boolean;
  }[] = [];

  if (props.validSongs.length > 0) {
    list.push({
      id: "assign",
      label: t("missing_numbers_dialog.assign_and_play", {
        count: assignedCount.value,
      }),
      color: "primary",
      disabled: assignedCount.value === 0 || hasAnyRowError.value,
    });
  }

  list.push({
    id: "skip",
    label: t("missing_numbers_dialog.play_anyway"),
    color: "grey-4",
    disabled: false,
  });

  list.push({
    id: "cancel",
    label: t("missing_numbers_dialog.cancel"),
    color: "grey-5",
    disabled: false,
  });

  return list;
});

function setInputRef(
  index: number,
  el: Element | ComponentPublicInstance | null,
) {
  if (el instanceof HTMLInputElement) {
    inputRefs.set(index, el);
  } else {
    inputRefs.delete(index);
  }
}

function setActionBtnRef(
  index: number,
  el: Element | ComponentPublicInstance | null,
) {
  const dom =
    el instanceof HTMLElement
      ? el
      : el && "$el" in el && el.$el instanceof HTMLElement
        ? el.$el
        : null;

  if (dom) {
    actionBtnRefs.set(index, dom);
  } else {
    actionBtnRefs.delete(index);
  }
}

function firstEnabledActionIndex(): number {
  const idx = actions.value.findIndex((item) => !item.disabled);

  return idx >= 0 ? idx : 0;
}

function focusActionButton(index: number) {
  void nextTick(() => {
    actionBtnRefs.get(index)?.focus();
  });
}

function moveAction(delta: number) {
  const total = actions.value.length;

  if (total === 0) {
    return;
  }

  focusedArea.value = "actions";
  let next = actionIndex.value;

  for (let i = 0; i < total; i += 1) {
    next = (next + delta + total) % total;

    if (!actions.value[next]?.disabled) {
      actionIndex.value = next;
      focusActionButton(next);

      return;
    }
  }
}

function onNumberInput(configPath: string, event: Event) {
  const input = event.target as HTMLInputElement;
  const digitsOnly = input.value.replace(/\D+/g, "").slice(0, 10);
  input.value = digitsOnly;
  assignedValues.value = {
    ...assignedValues.value,
    [configPath]: digitsOnly,
  };
}

function scrollRowIntoView(index: number) {
  void nextTick(() => {
    const container = listRef.value;

    if (!container) {
      return;
    }

    const rows = container.querySelectorAll(".missing-numbers-row");
    const target = rows[index] as HTMLElement | undefined;
    target?.scrollIntoView({ block: "nearest" });
  });
}

function selectListRow(index: number) {
  focusedArea.value = "list";
  listIndex.value = index;
}

function hoverAction(index: number) {
  if (actions.value[index]?.disabled) {
    return;
  }

  focusedArea.value = "actions";
  actionIndex.value = index;
}

async function runAction(id: ActionId) {
  if (assigning.value) {
    return;
  }

  if (id === "cancel") {
    open.value = false;

    return;
  }

  if (id === "skip") {
    open.value = false;
    emit("proceed");

    return;
  }

  if (assignedCount.value === 0 || hasAnyRowError.value) {
    return;
  }

  assigning.value = true;
  errorMessage.value = "";

  try {
    await assignSongNumbers(props.validSongs, assignedValues.value);
    open.value = false;
    emit("proceed");
  } catch (reason) {
    errorMessage.value =
      reason instanceof Error ? reason.message : String(reason);
  } finally {
    assigning.value = false;
  }
}

function handleKeyDown(event: KeyboardEvent) {
  if (!open.value || assigning.value) {
    return;
  }

  const key = remoteKey(event);
  const inInput = event.target instanceof HTMLInputElement;

  if (key === "Escape" || (key === "Backspace" && !inInput)) {
    event.preventDefault();
    event.stopImmediatePropagation();

    if (inInput) {
      (event.target as HTMLInputElement).blur();
      focusedArea.value = "list";

      return;
    }

    open.value = false;

    return;
  }

  if (key === "ArrowUp") {
    event.preventDefault();
    event.stopImmediatePropagation();

    if (inInput) {
      (event.target as HTMLInputElement).blur();
    }

    if (allSongs.value.length === 0) {
      return;
    }

    if (focusedArea.value === "actions") {
      focusedArea.value = "list";
      listIndex.value = allSongs.value.length - 1;
    } else if (listIndex.value > 0) {
      listIndex.value -= 1;
    }

    scrollRowIntoView(listIndex.value);

    return;
  }

  if (key === "ArrowDown") {
    event.preventDefault();
    event.stopImmediatePropagation();

    if (inInput) {
      (event.target as HTMLInputElement).blur();
    }

    if (focusedArea.value === "list") {
      if (listIndex.value < allSongs.value.length - 1) {
        listIndex.value += 1;
        scrollRowIntoView(listIndex.value);
      } else {
        focusedArea.value = "actions";

        if (actions.value[actionIndex.value]?.disabled) {
          actionIndex.value = firstEnabledActionIndex();
        }

        focusActionButton(actionIndex.value);
      }
    }

    return;
  }

  if (inInput && key !== "Enter") {
    return;
  }

  if (key === "ArrowLeft") {
    event.preventDefault();
    event.stopImmediatePropagation();

    if (focusedArea.value !== "actions") {
      focusedArea.value = "actions";
      actionIndex.value = firstEnabledActionIndex();
      focusActionButton(actionIndex.value);

      return;
    }

    moveAction(-1);

    return;
  }

  if (key === "ArrowRight") {
    event.preventDefault();
    event.stopImmediatePropagation();

    if (focusedArea.value !== "actions") {
      focusedArea.value = "actions";
      actionIndex.value = firstEnabledActionIndex();
      focusActionButton(actionIndex.value);

      return;
    }

    moveAction(1);

    return;
  }

  if (key === "Enter" && !event.repeat) {
    event.preventDefault();
    event.stopImmediatePropagation();

    if (inInput) {
      (event.target as HTMLInputElement).blur();
      focusedArea.value = "actions";
      actionIndex.value = firstEnabledActionIndex();
      focusActionButton(actionIndex.value);

      return;
    }

    if (focusedArea.value === "list") {
      const input = inputRefs.get(listIndex.value);

      if (input) {
        input.focus();
      } else {
        focusedArea.value = "actions";
        actionIndex.value = firstEnabledActionIndex();
        focusActionButton(actionIndex.value);
      }

      return;
    }

    const action = actions.value[actionIndex.value];

    if (action && !action.disabled) {
      void runAction(action.id);
    }
  }
}

watch(
  open,
  (isOpen) => {
    if (isOpen) {
      assignedValues.value = {};
      inputRefs.clear();
      actionBtnRefs.clear();
      focusedArea.value = props.validSongs.length > 0 ? "list" : "actions";
      listIndex.value = 0;
      actionIndex.value = firstEnabledActionIndex();
      errorMessage.value = "";
      window.addEventListener("keydown", handleKeyDown, true);

      if (focusedArea.value === "actions") {
        focusActionButton(actionIndex.value);
      }
    } else {
      window.removeEventListener("keydown", handleKeyDown, true);
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleKeyDown, true);
});
</script>
