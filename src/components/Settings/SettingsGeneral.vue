<template>
  <div class="settings-general">
    <p class="settings-empty">{{ $t("settings.general.empty") }}</p>
  </div>
</template>

<script lang="ts">
export default {
  name: "SettingsGeneral",
  setup() {},
};
</script>

<style scoped>
.settings-general {
  display: flex;
  flex-direction: column;
  gap: 24px;
  overflow: hidden;
}
</style>
