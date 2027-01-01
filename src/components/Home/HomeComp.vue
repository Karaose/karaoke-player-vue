<template>
  <div
    class="home-comp"
    tabindex="0"
    ref="homeComp"
  >
    <div class="background">
      <video
        :src="bg"
        autoplay
        loop
        muted
        playsinline
      />
    </div>
    <div class="background-cover"></div>
    <div class="content">
      <div class="title-container">
        <img
          src="/icons/favicon-96x96.png"
          alt="Karaose Logo"
          class="logo"
        />
        <h1>Karaose</h1>
      </div>
      <div class="button-container">
        <q-btn
          v-for="(btn, index) in btnObj"
          :key="index"
          class="btn-option"
          :class="{ selected: selectedIndex === index }"
          :label="
            $t(
              `title.${btn.label.toLowerCase().replace(' ', '_')}`,
            )
          "
          :disable="isOpeningPlayer"
          :loading="isOpeningPlayer && index === 0"
          :to="isOpeningPlayer ? undefined : btn.to"
          @click="btn.action"
          @focus="selectedIndex = index"
          @mouseover="handleMouseOver(index)"
          ref="buttons"
        />
      </div>
      <div class="footer">
        <p>{{ $t("title.credits") }}</p>
      </div>
    </div>
    <div class="edit-songs-corner">
      <div
        class="edit-songs-message"
        :class="{ 'is-visible': selectedIndex === editButtonIndex }"
        role="tooltip"
      >
        {{ $t("title.edit_songs") }}
      </div>
      <q-btn
        ref="editButton"
        round
        icon="edit"
        class="edit-icon-btn"
        :class="{ selected: selectedIndex === editButtonIndex }"
        :disable="isOpeningPlayer"
        :aria-label="$t('title.edit_songs')"
        @click="openEditSongs"
        @focus="selectedIndex = editButtonIndex"
        @mouseover="handleMouseOver(editButtonIndex)"
      />
    </div>
    <SettingsComp
      v-model="showSettings"
      :initial-tab="settingsTab"
      @closed="focusButton"
    />
    <q-dialog
      v-model="showEditSongs"
      @hide="focusButton"
    >
      <q-card
        dark
        style="width: 480px; max-width: 90vw"
        aria-labelledby="edit-songs-title"
        @keydown.enter.stop.prevent="closeEditSongs"
      >
        <q-card-section>
          <div
            id="edit-songs-title"
            class="text-h6"
          >
            {{ $t("title.edit_songs") }}
          </div>
        </q-card-section>
        <q-card-section>{{
          $t("edit_songs_dialog.message")
        }}</q-card-section>
        <q-card-actions align="right">
          <KeyboardLabel
            autofocus
            icon="keyboard_return"
            :label="$t('edit_songs_dialog.close')"
            @click="showEditSongs = false"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
    <q-dialog
      v-model="showNoSongs"
      @hide="focusButton"
    >
      <q-card
        dark
        style="width: 480px; max-width: 90vw"
        aria-labelledby="no-songs-title"
        @keydown.enter.stop.prevent="closeNoSongs"
      >
        <q-card-section>
          <div
            id="no-songs-title"
            class="text-h6"
          >
            {{ $t("no_songs_dialog.title") }}
          </div>
        </q-card-section>
        <q-card-section>{{
          $t("no_songs_dialog.message")
        }}</q-card-section>
        <q-card-actions align="right">
          <KeyboardLabel
            autofocus
            icon="keyboard_return"
            :label="$t('no_songs_dialog.ok')"
            @click="showNoSongs = false"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
    <MissingNumbersDialog
      v-model="showMissingNumbers"
      :valid-songs="missingValidSongs"
      :invalid-songs="missingInvalidSongs"
      :existing-numbers="missingExistingNumbers"
      @proceed="proceedToPlayer"
      @closed="focusButton"
    />
    <FpsCounter />
  </div>
</template>

<script lang="ts">
import "./HomeComp.scss";
import {
  defineComponent,
  onMounted,
  onUnmounted,
  ref,
  nextTick,
  watch,
} from "vue";
import bg from "../../assets/bg.mp4";
import { AudioManager } from "src/cores/managers/audio_manager";
import PlayerPitchDetector from "../Player/PlayerPitchDetector.vue";
import { AppManager } from "src/cores/managers/app_manager";
import { useRoute, useRouter } from "vue-router";
import SettingsComp from "../Settings/SettingsComp.vue";
import KeyboardLabel from "src/commons/KeyboardLabel.vue";
import FpsCounter from "src/commons/FpsCounter.vue";
import { remoteKey } from "src/cores/utils/remote_key";
import MissingNumbersDialog from "./MissingNumbersDialog.vue";
import {
  scanMissingNumberSongs,
  type MissingNumberSong,
} from "src/cores/player/missingNumbers";
import type { QBtn } from "quasar";

export default defineComponent({
  name: "HomeComp",
  components: {
    KeyboardLabel,
    FpsCounter,
    SettingsComp,
    PlayerPitchDetector,
    MissingNumbersDialog,
  },

  setup() {
    const router = useRouter();
    const route = useRoute();
    const showSettings = ref(false);
    const settingsTab = ref("");
    const showEditSongs = ref(false);
    const showNoSongs = ref(false);
    const isOpeningPlayer = ref(false);

    const reopenSettingsTab = sessionStorage.getItem(
      "reopen-settings-tab",
    );

    if (reopenSettingsTab) {
      sessionStorage.removeItem("reopen-settings-tab");
      settingsTab.value = reopenSettingsTab;
      showSettings.value = true;
    }

    if (sessionStorage.getItem("show-no-songs")) {
      sessionStorage.removeItem("show-no-songs");
      showNoSongs.value = true;
    }

    const closeEditSongs = (event: KeyboardEvent) => {
      if (!event.repeat) {
        showEditSongs.value = false;
      }
    };

    const closeNoSongs = (event: KeyboardEvent) => {
      if (!event.repeat) {
        showNoSongs.value = false;
      }
    };

    const showMissingNumbers = ref(false);
    const missingValidSongs = ref<MissingNumberSong[]>([]);
    const missingInvalidSongs = ref<MissingNumberSong[]>([]);
    const missingExistingNumbers = ref<number[]>([]);

    const proceedToPlayer = async () => {
      isOpeningPlayer.value = true;
      selectedIndex.value = 0;

      try {
        await router.push("/player");
      } catch {
        isOpeningPlayer.value = false;
      }
    };

    const openPlayer = async () => {
      if (isOpeningPlayer.value) {
        return;
      }

      isOpeningPlayer.value = true;
      selectedIndex.value = 0;

      try {
        const scan = await scanMissingNumberSongs();

        if (
          scan.validMissing.length > 0 ||
          scan.invalidMissing.length > 0
        ) {
          missingValidSongs.value = scan.validMissing;
          missingInvalidSongs.value = scan.invalidMissing;
          missingExistingNumbers.value = scan.existingNumbers;
          isOpeningPlayer.value = false;
          showMissingNumbers.value = true;

          return;
        }
      } catch {
        /* If scanning fails, proceed normally so Play is never blocked. */
      }

      await proceedToPlayer();
    };

    watch(
      () => {
        return route.query.settings;
      },
      (value) => {
        if (value === "open") {
          settingsTab.value =
            typeof route.query.settingsTab === "string"
              ? route.query.settingsTab
              : "";
          showSettings.value = true;
          const query = { ...route.query };
          delete query.settings;
          delete query.settingsTab;
          router.replace({ query });
        }
      },
      { immediate: true },
    );

    const selectedIndex = ref(0);
    const lastMenuIndex = ref(0);
    const buttons = ref<QBtn[]>([]);
    const editButton = ref<QBtn | null>(null);
    const homeComp = ref<HTMLElement | null>(null);

    const quitApp = () => {
      if (isOpeningPlayer.value) {
        return;
      }

      AppManager.quitApp();
    };

    const openEditSongs = () => {
      if (isOpeningPlayer.value) {
        return;
      }

      showEditSongs.value = true;
    };

    const btnObj = [
      {
        label: "play_songs",
        action: () => {
          void openPlayer();
        },
        to: undefined,
      },
      {
        label: "online_karaoke",
        action: () => {
          if (isOpeningPlayer.value) {
            return;
          }

          void router.push("/online-karaoke");
        },
        to: "/online-karaoke",
      },
      {
        label: "get_more_songs",
        action: () => {
          if (isOpeningPlayer.value) {
            return;
          }

          void router.push("/get-more-songs");
        },
        to: "/get-more-songs",
      },
      {
        label: "pitch_detector",
        action: () => {
          if (isOpeningPlayer.value) {
            return;
          }

          void router.push("/pitch-detector");
        },
        to: "/pitch-detector",
      },
      {
        label: "settings",
        action: () => {
          if (isOpeningPlayer.value) {
            return;
          }

          showSettings.value = true;
        },
        to: undefined,
      },
      {
        label: "quit",
        action: quitApp,
        to: undefined,
      },
    ];

    const editButtonIndex = btnObj.length;

    const playTitleMusic = () => {
      AudioManager.instance().playHomeMusic();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isOpeningPlayer.value) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }

      if (showNoSongs.value) {
        const key = remoteKey(event);

        if (key === "Enter" || key === "Escape") {
          event.preventDefault();
          event.stopImmediatePropagation();
          consumedKeys.add(event.code || event.key);

          if (!event.repeat) {
            showNoSongs.value = false;
          }
        }

        return;
      }

      if (
        showSettings.value ||
        showEditSongs.value ||
        showMissingNumbers.value
      ) {
        return;
      }

      switch (remoteKey(event)) {
        case "ArrowLeft":
          event.preventDefault();
          event.stopImmediatePropagation();
          consumedKeys.add(event.code || event.key);

          if (selectedIndex.value === editButtonIndex) {
            selectedIndex.value = lastMenuIndex.value;
          } else {
            selectedIndex.value = Math.max(
              0,
              selectedIndex.value - 1,
            );
            lastMenuIndex.value = selectedIndex.value;
          }

          focusButton();
          break;
        case "ArrowUp":
          event.preventDefault();
          event.stopImmediatePropagation();
          consumedKeys.add(event.code || event.key);
          selectedIndex.value = Math.max(
            0,
            selectedIndex.value - 1,
          );

          if (selectedIndex.value < editButtonIndex) {
            lastMenuIndex.value = selectedIndex.value;
          }

          focusButton();
          break;
        case "ArrowRight":
          event.preventDefault();
          event.stopImmediatePropagation();
          consumedKeys.add(event.code || event.key);

          if (selectedIndex.value < editButtonIndex) {
            lastMenuIndex.value = selectedIndex.value;
            selectedIndex.value = editButtonIndex;
          }

          focusButton();
          break;
        case "ArrowDown":
          event.preventDefault();
          event.stopImmediatePropagation();
          consumedKeys.add(event.code || event.key);
          selectedIndex.value = Math.min(
            editButtonIndex,
            selectedIndex.value + 1,
          );

          if (selectedIndex.value < editButtonIndex) {
            lastMenuIndex.value = selectedIndex.value;
          }

          focusButton();
          break;
        case "Enter":
          event.preventDefault();
          event.stopImmediatePropagation();
          consumedKeys.add(event.code || event.key);
          if (event.repeat) {
            return;
          }

          if (selectedIndex.value === editButtonIndex) {
            openEditSongs();
          } else {
            btnObj[selectedIndex.value]?.action();
          }

          break;
      }
    };

    const consumedKeys = new Set<string>();

    const handleKeyUp = (event: KeyboardEvent) => {
      if (consumedKeys.delete(event.code || event.key)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };

    const handleMouseOver = (index: number) => {
      if (
        isOpeningPlayer.value ||
        showSettings.value ||
        showEditSongs.value ||
        showNoSongs.value ||
        showMissingNumbers.value
      ) {
        return;
      }

      if (index < editButtonIndex) {
        lastMenuIndex.value = index;
      }

      selectedIndex.value = index;
      focusButton();
    };

    const focusButton = () => {

      nextTick(() => {
        if (selectedIndex.value === editButtonIndex) {
          (editButton.value?.$el as HTMLElement)?.focus();
          return;
        }

        if (buttons.value[selectedIndex.value]) {
          (
            buttons.value[selectedIndex.value]
              ?.$el as HTMLElement
          )?.focus();
        }
      });

    };

    onMounted(() => {
      window.addEventListener(
        "keydown",
        handleKeyDown,
        true,
      );
      window.addEventListener("keyup", handleKeyUp, true);
      playTitleMusic();
      if (homeComp.value && !showSettings.value) {
        homeComp.value.focus();
      }

      nextTick(() => {
        if (
          buttons.value.length > 0 &&
          !showSettings.value
        ) {
          (buttons.value[0]?.$el as HTMLElement)?.focus();
        }
      });

    });

    onUnmounted(() => {
      window.removeEventListener(
        "keydown",
        handleKeyDown,
        true,
      );
      window.removeEventListener(
        "keyup",
        handleKeyUp,
        true,
      );
      AudioManager.instance().stopHomeMusic();
    });

    return {
      bg,
      showSettings,
      settingsTab,
      showEditSongs,
      closeEditSongs,
      showNoSongs,
      showMissingNumbers,
      missingValidSongs,
      missingInvalidSongs,
      missingExistingNumbers,
      proceedToPlayer,
      closeNoSongs,
      isOpeningPlayer,
      focusButton,
      quitApp,
      openEditSongs,
      PlayerPitchDetector,
      selectedIndex,
      editButtonIndex,
      btnObj,
      buttons,
      editButton,
      homeComp,
      handleKeyDown,
      handleMouseOver,
    };
  },

});
</script>
