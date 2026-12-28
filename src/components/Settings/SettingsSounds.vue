<template>
  <div class="settings-sounds">
    <div class="setting-section">
      <div class="setting-row">
        <p class="label">
          {{ $t("settings.sounds.homeMusic") }}
        </p>
        <SettingsOnOff
          v-model="homeMusicEnabled"
          :label="t('settings.sounds.homeMusic')"
          @update:model-value="handleToggleHomeMusic"
        />
      </div>
      <SettingsNumber
        v-if="homeMusicEnabled"
        :model-value="Math.round(homeMusicVolume * 100)"
        :label="t('settings.sounds.homeMusic')"
        suffix="%"
        @update:model-value="
          handleHomeVolumeChange($event / 100)
        "
      />
    </div>

    <div class="setting-section">
      <div class="setting-row">
        <p class="label">
          {{ $t("settings.sounds.waitingMusic") }}
        </p>
        <SettingsOnOff
          v-model="waitingMusicEnabled"
          :label="t('settings.sounds.waitingMusic')"
          @update:model-value="handleToggleWaitingMusic"
        />
      </div>
      <SettingsNumber
        v-if="waitingMusicEnabled"
        :model-value="Math.round(waitingMusicVolume * 100)"
        :label="t('settings.sounds.waitingMusic')"
        suffix="%"
        @update:model-value="
          handleWaitingVolumeChange($event / 100)
        "
      />
    </div>

    <div class="setting-section setting-row">
      <p class="label">
        {{ $t("settings.sounds.pianoCueVolume") }}
      </p>
      <SettingsNumber
        :model-value="pianoCueVolume"
        :label="t('settings.sounds.pianoCueVolume')"
        :min="0"
        :max="600"
        :step="10"
        suffix="%"
        @update:model-value="handlePianoCueVolumeChange"
      />
    </div>

    <div class="setting-section setting-row">
      <p class="label">
        {{ $t("settings.sounds.soundfont") }}
      </p>
      <SettingsSelect
        v-model="selectedSoundfont"
        :aria-label="t('settings.sounds.soundfont')"
        :options="soundfontOptions"
        option-label="name"
        outlined
        dense
        dark
        class="font-choice"
        @update:model-value="handleChangeSoundfont"
      />
    </div>
  </div>
</template>

<script lang="ts">
import SettingsNumber from "./SettingsNumber.vue";
import SettingsOnOff from "./SettingsOnOff.vue";
import SettingsSelect from "./SettingsSelect.vue";
import "./SettingsSounds.scss";
import { ref, onMounted } from "vue";
import { useI18n } from "vue-i18n";
import { SettingsManager } from "src/cores/managers/settings_manager";
import { DirectoryManager } from "src/cores/managers/directory_manager";

export default {
  components: {
    SettingsSelect,
    SettingsNumber,
    SettingsOnOff,
  },
  name: "SettingsSounds",

  setup() {
    const { t } = useI18n({ useScope: "global" });

    const homeMusicEnabled = ref(
      SettingsManager.instance().getSettingsHomeMusic() ??
        true,
    );
    const waitingMusicEnabled = ref(
      SettingsManager.instance().getSettingsWaitingMusic() ??
        true,
    );
    const homeMusicVolume = ref(
      SettingsManager.instance().getSettingsHomeMusicVolume() ??
        0.5,
    );
    const waitingMusicVolume = ref(
      SettingsManager.instance().getSettingsWaitingMusicVolume() ??
        0.5,
    );
    const pianoCueVolume = ref(
      SettingsManager.instance().getPianoCueVolume(),
    );

    const soundfontOptions = ref<{ name: string }[]>([
      { name: "Default" },
    ]);
    const selectedSoundfont = ref<{ name: string }>({
      name: "Default",
    });

    const loadSoundfonts = async () => {
      const soundfonts =
        await DirectoryManager.instance().getSoundfontFiles();

      soundfontOptions.value = [
        { name: "Default" },
        ...soundfonts.map((sf: any) => ({ name: sf.name })),
      ];

      const currentName =
        SettingsManager.instance().getSettingsSoundfontFile();
      if (currentName) {

        selectedSoundfont.value = soundfonts.find(
          (sf: any) => sf.name === currentName,
        ) || {
          name: "Default",
        };

      } else {
        selectedSoundfont.value = { name: "Default" };
      }
    };

    const handleToggleHomeMusic = (enabled: boolean) => {
      homeMusicEnabled.value = enabled;
      SettingsManager.instance().setSettingsHomeMusic(
        enabled,
      );
    };

    const handleToggleWaitingMusic = (enabled: boolean) => {
      waitingMusicEnabled.value = enabled;
      SettingsManager.instance().setSettingsWaitingMusic(
        enabled,
      );
    };

    const handleHomeVolumeChange = (volume: number) => {
      homeMusicVolume.value = volume;
      SettingsManager.instance().setSettingsHomeMusicVolume(
        volume,
      );
    };

    const handleWaitingVolumeChange = (volume: number) => {
      waitingMusicVolume.value = volume;
      SettingsManager.instance().setSettingsWaitingMusicVolume(
        volume,
      );
    };

    const handlePianoCueVolumeChange = (volume: number) => {
      pianoCueVolume.value = volume;
      SettingsManager.instance().setPianoCueVolume(volume);
    };

    const handleChangeSoundfont = (
      newSoundfont: { name: string } | null,
    ) => {
      if (newSoundfont) {
        selectedSoundfont.value = newSoundfont;
        if (newSoundfont.name === "Default") {
          SettingsManager.instance().setSettingsSoundfontFile(
            null,
          );
        } else {
          SettingsManager.instance().setSettingsSoundfontFile(
            newSoundfont.name,
          );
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
      pianoCueVolume,
      soundfontOptions,
      selectedSoundfont,
      handleToggleHomeMusic,
      handleToggleWaitingMusic,
      handleHomeVolumeChange,
      handleWaitingVolumeChange,
      handlePianoCueVolumeChange,
      handleChangeSoundfont,
      t,
    };
  },

};
</script>
