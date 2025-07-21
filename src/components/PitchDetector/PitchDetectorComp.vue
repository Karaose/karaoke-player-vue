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
import './PitchDetectorComp.scss'
import { useRouter } from 'vue-router';

export default {
  name: 'PitchDetectorComp',
  setup() {

    const router = useRouter();
    const isListening = ref(false);
    const currentNote = ref<any>(null);
    const lastNote = ref<any>(null);
    const volumePercent = ref(0);
    const errorMessage = ref('');

    let audioContext: AudioContext | null = null;
    let analyser: AnalyserNode | null = null;
    let mediaStreamSource: MediaStreamAudioSourceNode | null = null;
    let rafID: number | null = null;
    const buflen = 2048;
    const buf = new Float32Array(buflen);
    let _stream: MediaStream | null = null;

    const noteStrings = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

    const detuneClass = computed(() => {
      if (!currentNote.value) return '';
      return currentNote.value.detuneAmount > 0 ? 'sharp' : 'flat';
    });

    // Implements the auto-correlation method for pitch detection

    function autoCorrelate(buf: Float32Array, sampleRate: number) {
      let bufferSize = buf.length;
      let rms = 0;

      for (let i = 0; i < bufferSize; i++) {
        const val = buf[i];
        rms += val * val;
      }
      rms = Math.sqrt(rms / bufferSize);
      if (rms < 0.01) // not enough signal
        return -1;

      let r1 = 0, r2 = bufferSize - 1, thres = 0.2;
      for (let i = 0; i < bufferSize / 2; i++)
        if (Math.abs(buf[i]) < thres) { r1 = i; break; }
      for (let i = 1; i < bufferSize / 2; i++)
        if (Math.abs(buf[bufferSize - i]) < thres) { r2 = bufferSize - i; break; }

      const newBuf = buf.slice(r1, r2);
      bufferSize = newBuf.length;

      const c = new Array(bufferSize).fill(0);
      for (let i = 0; i < bufferSize; i++)
        for (let j = 0; j < bufferSize - i; j++)
          c[i] = c[i] + newBuf[j] * newBuf[j + i];

      let d = 0;

      while (c[d] > c[d + 1]) {
        d++;
      }

      let maxval = -1, maxpos = -1;
      for (let i = d; i < bufferSize; i++) {
        if (c[i] > maxval) {
          maxval = c[i];
          maxpos = i;
        }
      }
      let T0 = maxpos;

      const x1 = c[T0 - 1], x2 = c[T0], x3 = c[T0 + 1];
      const a = (x1 + x3 - 2 * x2) / 2;
      const b = (x3 - x1) / 2;
      if (a) T0 = T0 - b / (2 * a);

      return sampleRate / T0;
    }

    function noteFromPitch(frequency: number) {
      const noteNum = 12 * (Math.log(frequency / 440) / Math.log(2));
      return Math.round(noteNum) + 69;
    }

    function frequencyFromNoteNumber(note: number) {
      return 440 * Math.pow(2, (note - 69) / 12);
    }

    function centsOffFromPitch(frequency: number, note: number) {
      return Math.floor(1200 * Math.log(frequency / frequencyFromNoteNumber(note)) / Math.log(2));
    }

    function updatePitch() {
      if (!analyser || !audioContext) return;

      analyser.getFloatTimeDomainData(buf);

      // Calculate volume
      let sum = 0;
      for (let i = 0; i < buf.length; i++) {
        sum += Math.abs(buf[i]);
      }
      const avgVolume = sum / buf.length;
      volumePercent.value = Math.min(100, avgVolume * 200);

      const ac = autoCorrelate(buf, audioContext.sampleRate);

      if (ac == -1) {
        currentNote.value = null;
      } else {
        const pitch = ac;
        const soundData: any = {};
        soundData.pitchRounded = Math.round(pitch);
        const noteNumber = noteFromPitch(pitch);
        soundData.noteNumber = noteNumber;
        soundData.noteText = noteStrings[noteNumber % 12];
        soundData.detuneAmount = centsOffFromPitch(pitch, noteNumber);

        currentNote.value = soundData;
        lastNote.value = soundData;
      }

      rafID = requestAnimationFrame(updatePitch);
    }

    function gotStream(stream: MediaStream) {
      _stream = stream;

      //Grab input mic stream
      mediaStreamSource = audioContext!.createMediaStreamSource(stream);
      analyser = audioContext!.createAnalyser();
      analyser.fftSize = 2048;
      mediaStreamSource.connect(analyser);

      isListening.value = true;
      updatePitch();
    }

    function handleError(error: Error) {
      console.error('Error accessing microphone:', error);
      errorMessage.value = 'Could not access microphone. Please ensure you have granted permission.';
    }

    const startDetection = async () => {
      try {
        errorMessage.value = '';

        window.AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        audioContext = new AudioContext();

        // Get user media
        const constraints = {
          audio: {
            echoCancellation: false,
            autoGainControl: false,
            noiseSuppression: false,
            latency: 0
          }
        };

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        gotStream(stream);
      } catch (error) {
        handleError(error as Error);
      }
    };

    const stopDetection = () => {
      if (rafID) {
        cancelAnimationFrame(rafID);
        rafID = null;
      }

      if (_stream) {
        _stream.getTracks().forEach(track => track.stop());
        _stream = null;
      }

      if (mediaStreamSource) {
        mediaStreamSource.disconnect();
        mediaStreamSource = null;
      }

      if (analyser) {
        analyser.disconnect();
        analyser = null;
      }

      if (audioContext) {
        if (audioContext.state !== 'closed') {
          audioContext.close();
        }
        audioContext = null;
      }

      isListening.value = false;
      currentNote.value = null;
    };

    const handleBack = () => {
      router.push('/').catch(() => { });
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
