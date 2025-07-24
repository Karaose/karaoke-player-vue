<template>
  <div class="pitch-detector-comp">
    <h1>{{ $t('pitch_detector.title') }}</h1>
    <button class="btn-back" @click="handleBack">
      <q-icon name="arrow_back_ios_new" />
    </button>
    <div class="controls">
      <button @click="startDetection" :disabled="isListening">
        {{ $t('pitch_detector.buttons.start') }}
      </button>
      <button @click="stopDetection" :disabled="!isListening">
        {{ $t('pitch_detector.buttons.stop') }}
      </button>
    </div>

    <div class="display" v-if="isListening || lastNote">
      <div class="pitch-info">
        <p v-if="currentNote">
          {{ $t('pitch_detector.display.current_note') }} <strong>{{ currentNote.noteText }}</strong> ({{ currentNote.pitchRounded }} Hz)
          <span v-if="currentNote.detuneAmount !== 0" :class="detuneClass">
            {{ Math.abs(currentNote.detuneAmount) }} cents {{ $t(`pitch_detector.detune.${currentNote.detuneAmount > 0 ? 'sharp' : 'flat'}`) }}
          </span>
        </p>
        <p v-else>{{ $t('pitch_detector.display.no_note') }}</p>

        <p v-if="lastNote">
          {{ $t('pitch_detector.display.last_note') }} <strong>{{ lastNote.noteText }}</strong> ({{ lastNote.pitchRounded }} Hz)
        </p>
      </div>

      <div class="note-display">
        <div class="note">
          {{ currentNote ? currentNote.noteText : $t('pitch_detector.display.na') }}
          <div class="octave">
            {{ $t('pitch_detector.display.octave') }} {{ currentNote ? Math.floor(currentNote.noteNumber / 12) : $t('pitch_detector.display.na') }}
          </div>
        </div>
      </div>

      <div class="volume-meter">
        <div class="meter-bar" :style="{ width: volumePercent + '%' }"></div>
        <span>{{ $t('pitch_detector.display.volume') }} {{ volumePercent.toFixed(0) }}%</span>
      </div>
    </div>

    <div class="instructions" v-else>
      <p>{{ $t('pitch_detector.instructions.start') }}</p>
      <p>{{ $t('pitch_detector.instructions.permission') }}</p>
    </div>

    <div class="error" v-if="errorMessage">
      {{ errorMessage }}
    </div>
  </div>
</template>

<script lang="ts">
import { ref, computed, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { PitchDetectorCore } from 'src/cores/pitch_detector/init';
import './PitchDetectorComp.scss';

export default {
  name: 'PitchDetectorComp',
  setup() {
    const { t } = useI18n();
    const router = useRouter();
    const isListening = ref(false);
    const currentNote = ref<any>(null);
    const lastNote = ref<any>(null);
    const volumePercent = ref(0);
    const errorMessage = ref('');
    let pitchDetector: PitchDetectorCore | null = null;

    const detuneClass = computed(() => {
      if (!currentNote.value) return '';
      return currentNote.value.detuneAmount > 0 ? 'sharp' : 'flat';
    });

    const handleUpdate = (current: any, last: any, volume: number) => {
      currentNote.value = current;
      lastNote.value = last;
      volumePercent.value = volume;
    };

    const startDetection = async () => {
      try {
        errorMessage.value = '';
        pitchDetector = new PitchDetectorCore(handleUpdate);
        await pitchDetector.startDetection();
        isListening.value = true;
      } catch (error) {
        errorMessage.value = t('pitch_detector.errors.microphone_access');
        console.error(error);
      }
    };

    const stopDetection = () => {
      if (pitchDetector) {
        pitchDetector.stopDetection();
        pitchDetector = null;
      }
      isListening.value = false;
    };

    const handleBack = () => {
      router.push('/').catch(() => {});
    };

    onUnmounted(() => {
      stopDetection();
    });

    return {
      isListening,
      currentNote,
      lastNote,
      volumePercent,
      errorMessage,
      detuneClass,
      startDetection,
      stopDetection,
      handleBack
    };
  }
};
</script>
