<template>
  <q-dialog
    v-model="open"
    @show="focusActiveTab"
    @hide="emit('closed')"
  >
    <div
      ref="settingsRoot"
      class="settings-comp"
      style="width: 720px; max-width: 95vw"
    >
      <q-card
        dark
        class="settings-dialog"
        role="region"
        :aria-label="t('settings.title')"
      >
        <q-card-section class="settings-heading">
          <h2>{{ t("settings.title") }}</h2>
          <q-btn
            flat
            round
            dense
            icon="close"
            :aria-label="t('settings.close')"
            @click="open = false"
          />
        </q-card-section>

        <q-separator dark />

        <div class="settings-body">
          <q-tabs
            v-model="activeTab"
            vertical
            class="settings-tabs"
            active-color="primary"
          >
            <q-tab
              name="general"
              icon="tune"
              :label="t('settings.general.tab')"
              no-caps
            />
            <q-tab
              name="sounds"
              icon="volume_up"
              :label="t('settings.sounds.tab')"
              no-caps
            />
            <q-tab
              name="locales"
              icon="translate"
              :label="t('settings.locales')"
              no-caps
            />
            <q-tab
              name="lyrics"
              icon="lyrics"
              :label="t('settings.lyrics.tab')"
              no-caps
            />
            <q-tab
              name="online"
              icon="travel_explore"
              :label="t('settings.online.tab')"
              no-caps
            />
            <q-tab
              name="directories"
              icon="folder_open"
              :label="t('settings.directories.tab')"
              no-caps
            />
            <q-tab
              name="websocket"
              icon="cable"
              :label="t('settings.websocket.tab')"
              no-caps
            />
          </q-tabs>

          <q-separator
            dark
            vertical
          />

          <q-tab-panels
            v-model="activeTab"
            class="settings-panel"
          >
            <q-tab-panel name="general">
              <h6>{{ t("settings.general.tab") }}</h6>
              <SettingsGeneral />
            </q-tab-panel>
            <q-tab-panel name="sounds">
              <h6>{{ t("settings.sounds.tab") }}</h6>
              <SettingsSounds />
            </q-tab-panel>
            <q-tab-panel name="locales">
              <h6>{{ t("settings.locales") }}</h6>
              <SettingsLanguages />
            </q-tab-panel>
            <q-tab-panel name="lyrics">
              <h6>{{ t("settings.lyrics.tab") }}</h6>
              <SettingsLyrics />
            </q-tab-panel>
            <q-tab-panel name="directories">
              <h6>{{ t("settings.directories.tab") }}</h6>
              <SettingsDirectories />
            </q-tab-panel>
            <q-tab-panel name="online">
              <h6>{{ t("settings.online.tab") }}</h6>
              <SettingsOnline />
            </q-tab-panel>
            <q-tab-panel name="websocket">
              <h6>{{ t("settings.websocket.tab") }}</h6>
              <SettingsWebSocket />
            </q-tab-panel>
          </q-tab-panels>
        </div>
        <footer class="settings-hints">
          <KeyboardLabel
            :icons="[
              'keyboard_arrow_left',
              'keyboard_arrow_right',
              'keyboard_arrow_up',
              'keyboard_arrow_down',
            ]"
            :label="t('settings.remote.navigate')"
          />
          <KeyboardLabel
            icon="keyboard_return"
            :label="t('settings.remote.select')"
          />
          <KeyboardLabel
            icon="arrow_back"
            :label="t('settings.remote.back')"
            @click="goBack"
          />
        </footer>
      </q-card>
    </div>
  </q-dialog>
</template>

<script lang="ts">
import type { InjectionKey, Ref } from "vue";

export const settingsPopupKey: InjectionKey<
  Ref<(() => void) | null>
> = Symbol("settingsPopup");
</script>

<script setup lang="ts">
import {
  nextTick,
  onMounted,
  onBeforeUnmount,
  provide,
  ref,
  watch,
} from "vue";
import KeyboardLabel from "src/commons/KeyboardLabel.vue";
import { useI18n } from "vue-i18n";
import SettingsDirectories from "./SettingsDirectories.vue";
import SettingsLanguages from "./SettingsLanguages.vue";
import SettingsLyrics from "./SettingsLyrics.vue";
import SettingsGeneral from "./SettingsGeneral.vue";
import SettingsSounds from "./SettingsSounds.vue";
import SettingsOnline from "./SettingsOnline.vue";
import SettingsWebSocket from "./SettingsWebSocket.vue";

const props = defineProps<{ initialTab?: string }>();
const open = defineModel<boolean>({ required: true });
const emit = defineEmits<{ closed: [] }>();
const { t } = useI18n();
const activeTab = ref("general");

watch(
  [() => props.initialTab, () => open.value],
  ([tab, isOpen]) => {
    if (
      isOpen &&
      tab &&
      [
        "general",
        "sounds",
        "locales",
        "lyrics",
        "directories",
        "online",
        "websocket",
      ].includes(tab)
    ) {
      activeTab.value = tab;
    }
  },
  { immediate: true },
);

const settingsRoot = ref<HTMLElement>();
const closePopup = ref<(() => void) | null>(null);
provide(settingsPopupKey, closePopup);
const consumedKeys = new Set<string>();

function consume(event: KeyboardEvent) {
  event.preventDefault();
  event.stopImmediatePropagation();
  consumedKeys.add(event.key);
}

function handleKeyUp(event: KeyboardEvent) {
  if (event.key === "Tab" || event.keyCode === 9) {
    return;
  }
  // Quasar toggles and dialog Escape handlers also act on key release.
  // Suppress releases for actions already handled on keydown.
  if (consumedKeys.delete(event.key)) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}

function focusElement(element?: HTMLElement | null) {
  element?.focus();
  element?.scrollIntoView({ block: "nearest" });
}

function focusActiveTab() {
  focusElement(
    settingsRoot.value?.querySelector<HTMLElement>(
      ".q-tab--active",
    ),
  );
}

function panelControls() {

  return Array.from(
    settingsRoot.value?.querySelectorAll<HTMLElement>(
      '.q-tab-panel button:not([tabindex="-1"]), .q-tab-panel [data-settings-choice], .q-tab-panel [role="spinbutton"], .q-tab-panel [role="combobox"], .q-tab-panel input[data-hex-input], .q-tab-panel input[data-settings-text]',
    ) ?? [],
  ).filter(
    (element) =>
      element.getClientRects().length > 0 &&
      !element.matches(':disabled, [aria-disabled="true"]'),
  );

}

function rowControls(row: HTMLElement): HTMLElement[] {
  return Array.from(
    row.querySelectorAll<HTMLElement>(
      'button:not([tabindex="-1"]), input[data-settings-text], [role="combobox"]',
    ),
  ).filter((element) => {
    return (
      element.getClientRects().length > 0 &&
      !element.matches(':disabled, [aria-disabled="true"]')
    );
  });
}

function verticalStops(): HTMLElement[] {
  const seenRows = new Set<HTMLElement>();
  const stops: HTMLElement[] = [];

  for (const control of panelControls()) {
    const row = control.closest<HTMLElement>(
      "[data-settings-row]",
    );

    if (row) {
      if (seenRows.has(row)) {
        continue;
      }

      seenRows.add(row);
    }

    stops.push(control);
  }

  return stops;
}

function goBack() {
  const focused =
    document.activeElement as HTMLElement | null;
  const colorPicker = focused?.closest<HTMLElement>(
    "[data-color-picker]",
  );
  const expandedColor =
    colorPicker?.querySelector<HTMLButtonElement>(
      '[aria-expanded="true"]',
    );
  if (expandedColor) {
    expandedColor.click();
    focusElement(expandedColor);
  } else if (focused?.closest(".settings-panel")) {
    focusActiveTab();
  } else {
    open.value = false;
  }
}

function handleRemote(event: KeyboardEvent) {
  if (event.key === "Tab" || event.keyCode === 9) {
    return;
  }
  if (!open.value || !settingsRoot.value) {
    return;
  }
  const focused =
    document.activeElement as HTMLElement | null;
  // Active text editing keeps caret navigation, deletion and submission local.
  const isEditingText =
    focused?.matches("[data-settings-text]") &&
    !(focused as HTMLInputElement).readOnly;

  if (
    isEditingText &&
    [
      "ArrowLeft",
      "ArrowRight",
      "Backspace",
      "Enter",
    ].includes(event.key)
  ) {
    return;
  }
  if (
    focused?.matches("[data-hex-input]") &&
    [
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
      "Backspace",
      "Enter",
    ].includes(event.key)
  ) {
    return;
  }
  const isBack =
    [
      "Escape",
      "Backspace",
      "BrowserBack",
      "GoBack",
    ].includes(event.key) ||
    [10009, 461, 4].includes(event.keyCode);
  // QSelect teleports its menu. Keep its native arrow/Enter handling and
  // dismiss it before navigating back out of the panel.
  if (closePopup.value) {
    if (isBack) {
      consume(event);
      if (!event.repeat) {
        closePopup.value();
      }
    }
    return;
  }
  if (isBack) {
    consume(event);
    if (!event.repeat) {
      goBack();
    }
    return;
  }
  if (!focused || !settingsRoot.value.contains(focused)) {
    return;
  }
  const tabs = Array.from(
    settingsRoot.value.querySelectorAll<HTMLElement>(
      ".q-tab",
    ),
  );
  const tab = focused.closest<HTMLElement>(".q-tab");
  const controls = panelControls();
  const isArrow = [
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
  ].includes(event.key);
  if (isArrow) {
    // Left/right adjust values; up/down move between controls.
    if (
      focused.closest(
        "[data-settings-number], [data-settings-choice]",
      ) &&
      ["ArrowLeft", "ArrowRight"].includes(event.key)
    ) {
      return;
    }
    consume(event);
    if (tab) {
      if (event.key === "ArrowRight") {
        focusElement(controls[0]);
      } else if (
        event.key === "ArrowUp" ||
        event.key === "ArrowDown"
      ) {
        const index =
          (tabs.indexOf(tab) +
            (event.key === "ArrowDown" ? 1 : -1) +
            tabs.length) %
          tabs.length;
        tabs[index]?.click();

        void nextTick(() => focusElement(tabs[index]));

      }
    } else if (
      event.key === "ArrowLeft" ||
      event.key === "ArrowRight"
    ) {
      const row = focused.closest<HTMLElement>(
        "[data-settings-row]",
      );

      if (row) {
        const items = rowControls(row);
        const rowIndex = items.indexOf(focused);

        if (event.key === "ArrowLeft") {
          if (rowIndex > 0) {
            focusElement(items[rowIndex - 1]);
          } else {
            focusActiveTab();
          }
        } else if (
          rowIndex >= 0 &&
          rowIndex < items.length - 1
        ) {
          focusElement(items[rowIndex + 1]);
        }
      } else if (event.key === "ArrowLeft") {
        focusActiveTab();
      }
    } else if (
      event.key === "ArrowUp" ||
      event.key === "ArrowDown"
    ) {
      const stops = verticalStops();
      const row = focused.closest<HTMLElement>(
        "[data-settings-row]",
      );
      const currentStop = row
        ? rowControls(row)[0]
        : (focused.closest<HTMLElement>(
            "[data-settings-number], [data-settings-choice]",
          ) ?? focused);
      const index = currentStop
        ? stops.indexOf(currentStop)
        : -1;

      if (index < 0) {
        focusActiveTab();
      } else {
        focusElement(
          stops[
            (index +
              (event.key === "ArrowDown" ? 1 : -1) +
              stops.length) %
              stops.length
          ],
        );
      }
    }
    return;
  }
  if (
    ["Enter", "Accept", "Select", "OK"].includes(
      event.key,
    ) ||
    [13, 23, 66].includes(event.keyCode)
  ) {
    if (focused.matches('[role="combobox"]')) {
      return;
    }
    consume(event);
    if (event.repeat) {
      return;
    }
    if (tab) {
      focusElement(controls[0]);
    } else if (
      !focused.matches(
        '[role="spinbutton"], [data-settings-choice]',
      )
    ) {
      focused.click();
    }
  }
}

onMounted(() => {
  window.addEventListener("keydown", handleRemote, true);
  window.addEventListener("keyup", handleKeyUp, true);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleRemote, true);
  window.removeEventListener("keyup", handleKeyUp, true);
});
</script>

<style lang="scss" src="./SettingsComp.scss"></style>
