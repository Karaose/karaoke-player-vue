<template>
  <div class="player-pitch-detector">
    <h1>Voice Pitch Detector</h1>
    <button class="btn-back" @click="handleBack">
      <q-icon name="arrow_back_ios_new" />
    </button>
    <div class="controls">
      <button @click="startDetection" :disabled="isListening">Start Detection</button>
      <button @click="stopDetection" :disabled="!isListening">Stop Detection</button>
    </div>

    <div class="display" v-if="isListening || lastNote">
      <div class="pitch-info">
        <p v-if="currentNote">
          Current note: <strong>{{ currentNote.noteText }}</strong> ({{ currentNote.pitchRounded }} Hz)
          <span v-if="currentNote.detuneAmount !== 0" :class="detuneClass">
            {{ Math.abs(currentNote.detuneAmount) }} cents {{ currentNote.detuneAmount > 0 ? 'sharp' : 'flat' }}
          </span>
        </p>
        <p v-else>No note detected</p>

        <p v-if="lastNote">
          Last detected note: <strong>{{ lastNote.noteText }}</strong> ({{ lastNote.pitchRounded }} Hz)
        </p>
      </div>

      <div class="note-display">
        <div class="note">
          {{ currentNote ? currentNote.noteText : 'N/A' }}
          <div class="octave">
            Octave: {{ currentNote ? Math.floor(currentNote.noteNumber / 12) : 'N/A' }}
          </div>
        </div>
      </div>

      <div class="volume-meter">
        <div class="meter-bar" :style="{ width: volumePercent + '%' }"></div>
        <span>Input volume: {{ volumePercent.toFixed(0) }}%</span>
      </div>
    </div>

    <div class="instructions" v-else>
      <p>Click "Start Detection" to begin analyzing your voice pitch.</p>
      <p>Make sure your microphone is connected and you've granted permission.</p>
    </div>

    <div class="error" v-if="errorMessage">
      {{ errorMessage }}
    </div>
  </div>
</template>

<script lang="ts">
import { ref, computed, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { PitchDetectorCore } from 'src/cores/pitch_detector/init';
import './PitchDetectorComp.scss';

export default {
  name: 'PitchDetectorComp',
  setup() {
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
        errorMessage.value = 'Could not access microphone. Please ensure you have granted permission.';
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
