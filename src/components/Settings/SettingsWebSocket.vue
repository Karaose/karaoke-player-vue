<template>
  <form
    class="settings-websocket"
    @submit.prevent="save"
  >
    <div class="setting-row">
      <label class="label">{{
        t("settings.websocket.enable")
      }}</label>
      <SettingsOnOff
        v-model="enabled"
        :label="t('settings.websocket.enable')"
        @update:model-value="statusText = ''"
      />
    </div>

    <div class="setting-row">
      <label class="label">{{
        t("settings.websocket.status")
      }}</label>
      <span
        class="ws-status-badge"
        :class="`is-${ws.status.value}`"
      >
        <span class="ws-status-dot"></span>
        {{ statusLabel }}
      </span>
    </div>

    <div class="ws-fields">
      <div class="ws-field ws-field--host">
        <label for="ws-host">{{
          t("settings.websocket.host")
        }}</label>
        <input
          id="ws-host"
          v-model="host"
          data-settings-text
          type="text"
          spellcheck="false"
          autocapitalize="none"
          placeholder="127.0.0.1"
          @input="statusText = ''"
        />
      </div>

      <div class="ws-field ws-field--port">
        <label for="ws-port">{{
          t("settings.websocket.port")
        }}</label>
        <input
          id="ws-port"
          v-model.number="port"
          data-settings-text
          type="number"
          min="1"
          max="65535"
          placeholder="8765"
          @input="statusText = ''"
        />
      </div>
    </div>

    <p class="ws-url-preview">
      {{ t("settings.websocket.endpoint") }}:
      <code>{{ endpointUrl }}</code>
    </p>

    <p
      v-if="ws.lastError.value"
      class="ws-error-text"
    >
      {{ ws.lastError.value }}
    </p>

    <div class="ws-actions">
      <q-btn
        type="submit"
        outline
        no-caps
        color="primary"
        :label="t('settings.websocket.save')"
      />
      <q-btn
        type="button"
        outline
        no-caps
        color="grey-4"
        icon="refresh"
        :label="t('settings.websocket.reconnect')"
        :disable="!enabled"
        @click="reconnect"
      />
      <q-btn
        type="button"
        outline
        no-caps
        color="grey-4"
        icon="send"
        :label="t('settings.websocket.test')"
        :disable="!ws.isConnected()"
        @click="sendTest"
      />
    </div>

    <p
      v-if="statusText"
      role="status"
      class="ws-feedback"
    >
      {{ statusText }}
    </p>

    <p class="ws-hint">
      {{ t("settings.websocket.hint") }}
    </p>
  </form>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { SettingsManager } from "src/cores/managers/settings_manager";
import {
  buildWebSocketUrl,
  WebSocketManager,
} from "src/cores/managers/websocket_manager";
import SettingsOnOff from "./SettingsOnOff.vue";

const { t } = useI18n();
const settings = SettingsManager.instance();
const ws = WebSocketManager.instance();
const saved = settings.getWebSocketSettings();

const enabled = ref(saved.enabled);
const host = ref(saved.host);
const port = ref(saved.port);
const statusText = ref("");

const endpointUrl = computed(() => {
  return buildWebSocketUrl(host.value, port.value);
});

const statusLabel = computed(() => {
  const current = ws.status.value;

  if (current === "connected") {
    return t("settings.websocket.connected");
  }

  if (current === "connecting") {
    return t("settings.websocket.connecting");
  }

  if (current === "error") {
    return t("settings.websocket.error");
  }

  return t("settings.websocket.disconnected");
});

function save() {
  settings.setWebSocketSettings({
    enabled: enabled.value,
    host: host.value,
    port: port.value,
  });

  if (enabled.value) {
    ws.connect();
  } else {
    ws.disconnect();
  }

  statusText.value = t("settings.websocket.saved");
}

function reconnect() {
  save();
}

function sendTest() {
  const sent = ws.send("test", {
    message: "Hello from Karaose Player",
  });
  statusText.value = sent
    ? t("settings.websocket.test_sent")
    : t("settings.websocket.not_connected");
}
</script>

<style
  scoped
  lang="scss"
  src="./SettingsWebSocket.scss"
></style>
