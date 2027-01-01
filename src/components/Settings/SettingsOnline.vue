<template>
  <form
    class="settings-online"
    @submit.prevent="save"
  >
    <div class="setting-row">
      <label class="label">{{
        t("settings.online.provider")
      }}</label>
      <SettingsSelect
        v-model="provider"
        :options="providers"
        emit-value
        map-options
        outlined
        dense
        dark
        class="font-choice"
        :aria-label="t('settings.online.provider')"
        @update:model-value="status = ''"
      />
    </div>
    <div class="setting-row">
      <label class="label">{{
        t("settings.online.karaoke_only")
      }}</label>
      <SettingsOnOff
        v-model="karaokeOnly"
        :label="t('settings.online.karaoke_only')"
        @update:model-value="status = ''"
      />
    </div>
    <p>{{ t("settings.online.karaoke_only_hint") }}</p>
    <label for="online-backend-url">{{
      t("settings.online.backend_url")
    }}</label>
    <input
      id="online-backend-url"
      v-model="backendUrl"
      data-settings-text
      type="text"
      spellcheck="false"
      autocapitalize="none"
      :placeholder="backendUrlExample"
      @input="status = ''"
    />
    <p>{{ t("settings.online.backend_url_hint") }}</p>
    <template v-if="provider === 'youtube'">
      <label for="youtube-api-key">{{
        t("settings.online.api_key")
      }}</label>
      <div class="password-input-wrap">
        <input
          id="youtube-api-key"
          v-model="apiKey"
          data-settings-text
          :type="showApiKey ? 'text' : 'password'"
          autocomplete="new-password"
          spellcheck="false"
          autocapitalize="none"
          @input="status = ''"
        />
        <button
          type="button"
          class="password-toggle-button"
          :aria-label="showApiKey ? 'Hide API key' : 'Show API key'"
          @click="showApiKey = !showApiKey"
        >
          <q-icon
            :name="showApiKey ? 'visibility_off' : 'visibility'"
            size="18px"
          />
        </button>
      </div>
      <p>{{ t("settings.online.key_hint") }}</p>
    </template>
    <template v-else>
      <label for="online-json-endpoint">{{
        t("settings.online.endpoint")
      }}</label>
      <input
        id="online-json-endpoint"
        v-model="endpoint"
        data-settings-text
        type="text"
        spellcheck="false"
        autocapitalize="none"
        :placeholder="endpointExample"
        @input="status = ''"
      />
      <p>
        {{
          t("settings.online.endpoint_hint", {
            placeholder: queryPlaceholder,
          })
        }}
      </p>
      <div class="setting-row">
        <label class="label">{{
          t("settings.online.ignore_ssl")
        }}</label>
        <SettingsOnOff
          v-model="ignoreSsl"
          :label="t('settings.online.ignore_ssl')"
          @update:model-value="status = ''"
        />
      </div>
      <p>{{ t("settings.online.ignore_ssl_hint") }}</p>
      <p>{{ t("settings.online.format_hint") }}</p>
      <pre>{{ formatExample }}</pre>
    </template>
    <div class="online-settings-actions">
      <q-btn
        type="submit"
        outline
        no-caps
        color="primary"
        class="online-save-button"
        :label="t('settings.online.save')"
      />
      <p
        v-if="status"
        role="status"
        :class="{ 'online-settings-error': failed }"
      >
        {{ status }}
      </p>
    </div>
  </form>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { SettingsManager } from "src/cores/managers/settings_manager";
import { validateSearchSettings } from "src/cores/online_karaoke/youtube_search";
import SettingsSelect from "./SettingsSelect.vue";
import SettingsOnOff from "./SettingsOnOff.vue";

const { t } = useI18n();
const settings = SettingsManager.instance();
const saved = settings.getOnlineSearchSettings();
const provider = ref(saved.provider);
const apiKey = ref(saved.apiKey);
const showApiKey = ref(false);
const endpoint = ref(saved.endpoint);
const backendUrl = ref(saved.backendUrl);
const ignoreSsl = ref(saved.ignoreSsl);
const karaokeOnly = ref(saved.karaokeOnly);
const status = ref("");
const failed = ref(false);

const providers = computed(() => [
  { label: t("settings.online.youtube"), value: "youtube" },
  { label: t("settings.online.json"), value: "json" },
]);

const endpointExample =
  "https://example.com/search?q={{query}}";
const backendUrlExample = "http://localhost:3000";
const queryPlaceholder = "{{query}}";
const formatExample = JSON.stringify(
  [
    {
      title: "Song title — Karaoke",
      description: "Instrumental with lyrics",
      link: "https://www.youtube.com/watch?v=j_iOQhBmoqY",
      thumbnail:
        "https://i.ytimg.com/vi/j_iOQhBmoqY/hqdefault.jpg",
      channel: "Channel name",
      duration: "4:21",
    },
  ],
  null,
  2,
);

function save() {
  try {
    const value = {
      provider: provider.value,
      apiKey: apiKey.value,
      endpoint: endpoint.value,
      backendUrl: backendUrl.value,
      ignoreSsl: ignoreSsl.value,
      karaokeOnly: karaokeOnly.value,
    };
    validateSearchSettings(value);
    settings.setOnlineSearchSettings(value);
    failed.value = false;
    status.value = t("settings.online.saved");
  } catch (error) {
    failed.value = true;
    const code =
      error instanceof Error ? error.message : "";
    status.value = t(
      code === "API_KEY_REQUIRED"
        ? "settings.online.key_required"
        : code === "QUERY_PLACEHOLDER_REQUIRED"
          ? "settings.online.placeholder_required"
          : "settings.online.invalid_endpoint",
      { placeholder: "{{query}}" },
    );
  }
}
</script>

<style
  scoped
  lang="scss"
  src="./SettingsOnline.scss"
></style>
