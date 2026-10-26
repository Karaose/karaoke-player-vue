<template>
  <q-select
    ref="select"
    behavior="menu"
    disable-tab-selection
    @popup-show="onShow"
    @popup-hide="onHide"
  />
</template>

<script setup lang="ts">
import { inject, ref } from "vue";
import type { QSelect } from "quasar";
import { settingsPopupKey } from "./SettingsComp.vue";

const select = ref<QSelect>();
const popup = inject(settingsPopupKey);

const close = () => {
  select.value?.hidePopup();
  select.value?.focus();
};

function onShow() {
  if (popup) {
    popup.value = close;
  }
}

function onHide() {
  if (popup?.value === close) {
    popup.value = null;
  }
}
</script>
