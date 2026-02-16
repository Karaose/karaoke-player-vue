<template>
  <div class="home-comp" @keydown="handleKeyDown" tabindex="0" ref="homeComp">
    <div class="background">
      <video :src="bg" autoplay loop muted playsinline />
    </div>
    <div class="background-cover">
    </div>
    <div class="content">
      <div class="title-container">
        <h1>Karaoke Player</h1>
      </div>
      <div class="button-container">
        <q-btn
          v-for="(btn, index) in btnObj"
          :key="index"
          class="btn-option"
          :class="{ 'selected': selectedIndex === index }"
          :label="$t(`title.${btn.label.toLowerCase().replace(' ', '_')}`)"
          :to="btn.to"
          @click="btn.action"
          @focus="selectedIndex = index"
          @mouseover="handleMouseOver(index)"
          ref="buttons"
        />
      </div>
      <div class="footer">
        <p>{{$t('title.credits')}}</p>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import './HomeComp.scss';
import { defineComponent, onMounted, onUnmounted, ref, nextTick } from 'vue';
import bg from '../../assets/bg.mp4';
import { AudioManager } from 'src/cores/managers/audio_manager';
import PlayerPitchDetector from '../Player/PlayerPitchDetector.vue';
import { AppManager } from 'src/cores/managers/app_manager';
import { useRouter } from 'vue-router';

export default defineComponent({
  name: 'HomeComp',
  components: {
    PlayerPitchDetector
  },
  setup() {
    const router = useRouter();
    const selectedIndex = ref(0);
    const buttons = ref<HTMLElement[]>([]);
    const homeComp = ref<HTMLElement | null>(null);

    const quitApp = () => {
      AppManager.quitApp();
    };

    const btnObj = [
      {
        label: 'play_songs',
        action: () => router.push('/player'),
        to: '/player'
      },
      {
        label: 'edit_songs',
        action: () => router.push('/editor'),
        to: '/editor'
      },
      {
        label: 'pitch_detector',
        action: () => router.push('/pitch-detector'),
        to: '/pitch-detector'
      },
      {
        label: 'settings',
        action: () => router.push('/settings'),
        to: '/settings'
      },
      {
        label: 'quit',
        action: quitApp,
        to: undefined
      }
    ];

    const playTitleMusic = () => {
      AudioManager.instance().playHomeMusic();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      switch(event.key) {
        case 'ArrowUp':
          event.preventDefault();
          selectedIndex.value = Math.max(0, selectedIndex.value - 1);
          focusButton();
          break;
        case 'ArrowDown':
          event.preventDefault();
          selectedIndex.value = Math.min(btnObj.length - 1, selectedIndex.value + 1);
          focusButton();
          break;
        case 'Enter':
          event.preventDefault();
          btnObj[selectedIndex.value].action();
          break;
        case 'Tab':
          nextTick(() => {
            const focusedIndex = buttons.value.findIndex(btn => btn === document.activeElement);
            if (focusedIndex !== -1) {
              selectedIndex.value = focusedIndex;
            }
          });
          break;
      }
    };

    const handleMouseOver = (index: number) => {
      selectedIndex.value = index;
      focusButton();
    };

    const focusButton = () => {
      nextTick(() => {
        if (buttons.value[selectedIndex.value]) {
          (buttons.value[selectedIndex.value] as HTMLElement).focus();
        }
      });
    };

    onMounted(() => {
      playTitleMusic();
      if (homeComp.value) {
        homeComp.value.focus();
      }
      nextTick(() => {
        if (buttons.value.length > 0) {
          (buttons.value[0] as HTMLElement).focus();
        }
      });
    });

    onUnmounted(() => {
      AudioManager.instance().stopHomeMusic();
    });

    return {
      bg,
      quitApp,
      PlayerPitchDetector,
      selectedIndex,
      btnObj,
      buttons,
      homeComp,
      handleKeyDown,
      handleMouseOver
    };
  }
});
</script>
