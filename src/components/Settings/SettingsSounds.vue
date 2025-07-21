<template>
  <div class="settings-sounds">
    <div class="setting-section">
      <div class="toggle-row">
        <p class="label">{{ $t('settings.sounds.homeMusic') }}</p>
        <q-toggle v-model="homeMusicEnabled" color="primary" @update:model-value="handleToggleHomeMusic" />
      </div>
      <q-slider v-if="homeMusicEnabled" v-model="homeMusicVolume" :min="0" :max="1" :step="0.1"
        @update:model-value="handleHomeVolumeChange" color="primary" label-always
        :label-value="Math.round(homeMusicVolume * 100) + '%'" />
    </div>

    <div class="setting-section">
      <div class="toggle-row">
        <p class="label">{{ $t('settings.sounds.waitingMusic') }}</p>
        <q-toggle v-model="waitingMusicEnabled" color="primary" @update:model-value="handleToggleWaitingMusic" />
      </div>
      <q-slider v-if="waitingMusicEnabled" v-model="waitingMusicVolume" :min="0" :max="1" :step="0.1"
        @update:model-value="handleWaitingVolumeChange" color="primary" label-always
        :label-value="Math.round(waitingMusicVolume * 100) + '%'" />
    </div>

    <div class="setting-section">
      <p class="label">{{ $t('settings.sounds.soundfont') }}</p>
      <q-select v-model="selectedSoundfont" :options="soundfontOptions" option-label="name" outlined
        class="soundfont-selector" @update:model-value="handleChangeSoundfont" />
    </div>
  </div>
</template>

<script lang="ts">
import { ref, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { SettingsManager } from 'src/cores/player/managers/settings_manager';
import { DirectoryManager } from 'src/cores/player/managers/directory_manager';

export default {
  name: 'SettingsSounds',
  setup() {
    const { t } = useI18n({ useScope: 'global' })

    const homeMusicEnabled = ref(SettingsManager.instance().getSettingsHomeMusic() ?? true);
    const waitingMusicEnabled = ref(SettingsManager.instance().getSettingsWaitingMusic() ?? true);
    const homeMusicVolume = ref(SettingsManager.instance().getSettingsHomeMusicVolume() ?? 0.5);
    const waitingMusicVolume = ref(SettingsManager.instance().getSettingsWaitingMusicVolume() ?? 0.5);

    const soundfontOptions = ref<{ name: string }[]>([{ name: "Default" }]);
    const selectedSoundfont = ref<{ name: string }>({ name: "Default" });

    const loadSoundfonts = async () => {
      const soundfonts = await DirectoryManager.instance().getSoundfontFiles();
      soundfontOptions.value = [{ name: "Default" }, ...soundfonts.map((sf: any) => ({ name: sf.name }))];

      const currentName = SettingsManager.instance().getSettingsSoundfontFile();
      if (currentName) {
        selectedSoundfont.value = soundfonts.find((sf: any) => sf.name === currentName) || { name: "Default" };
      } else {
        selectedSoundfont.value = { name: "Default" };
      }
    };

    const handleToggleHomeMusic = (enabled: boolean) => {
      homeMusicEnabled.value = enabled;
      SettingsManager.instance().setSettingsHomeMusic(enabled);
    };

    const handleToggleWaitingMusic = (enabled: boolean) => {
      waitingMusicEnabled.value = enabled;
      SettingsManager.instance().setSettingsWaitingMusic(enabled);
    };

    const handleHomeVolumeChange = (volume: number) => {
      homeMusicVolume.value = volume;
      SettingsManager.instance().setSettingsHomeMusicVolume(volume);
    };

    const handleWaitingVolumeChange = (volume: number) => {
      waitingMusicVolume.value = volume;
      SettingsManager.instance().setSettingsWaitingMusicVolume(volume);
    };

    const handleChangeSoundfont = (newSoundfont: { name: string } | null) => {
      if (newSoundfont) {
        selectedSoundfont.value = newSoundfont;
        if (newSoundfont.name === "Default") {
          SettingsManager.instance().setSettingsSoundfontFile(null);
        } else {
          SettingsManager.instance().setSettingsSoundfontFile(newSoundfont.name);
        }
      }
    };

    onMounted(() => {
      loadSoundfonts();
    });

    return {
      homeMusicEnabled,
      waitingMusicEnabled,
      homeMusicVolume,
      waitingMusicVolume,
      soundfontOptions,
      selectedSoundfont,
      handleToggleHomeMusic,
      handleToggleWaitingMusic,
      handleHomeVolumeChange,
      handleWaitingVolumeChange,
      handleChangeSoundfont,
      t
    };
  }
};
</script>

<style scoped>
.settings-sounds {
  display: flex;
  flex-direction: column;
  gap: 24px;
  overflow: hidden;

  .q-slider {
    padding: 0 16px;
    box-sizing: border-box;
  }
}

.setting-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.label {
  margin: 0;
  font-size: 16px;
}

.soundfont-selector {
  width: 100%;
}
</style>
