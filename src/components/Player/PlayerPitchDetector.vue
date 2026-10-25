<template>
  <div class="player-pitch-detector" v-if="hasNodes && showJudgement">
    <!-- <div class="controls">
      <label>
        <input type="checkbox" v-model="ignoreOctaves" />
        Ignore Octaves (Show all octaves)
      </label>
    </div> -->
    <div class="note-rails">
      <div v-for="(rail, index) in rails" :key="index" class="note-rail" :style="{ height: `${railHeight}px` }">
        <div class="note-key" :class="[rail.isBlack ? 'note-key-black' : 'note-key-white']"
          :style="{ width: `${keyWidth}px` }"></div>
        <div class="note-track">
          <div class="scan-bar" :class="{ 'scan-bar-active': isNoteActive(rail.noteNumber) }"
            :style="{ left: `${scanBarPosition}%` }"></div>
          <div v-for="(node, nodeIndex) in rail.nodes" :key="nodeIndex" class="note-node" :class="{
            'note-node-active': isNodeActive(node, rail.noteNumber),
            'note-node-hit': node.hit
          }" :style="{
            left: `${calculateNodePosition(node.s)}%`,
            width: `${calculateNodeWidth(node.s, node.e)}%`,
          }"></div>
        </div>
      </div>
    </div>
    <div class="completion-display">
      Completion: {{ completionPercentage }}%
    </div>
  </div>
</template>

<script lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { JudgementNode, JudgementParser, PianoKey } from 'src/cores/player/parsers/judgementParser';
import { Song } from 'src/cores/player/obj/song';
import globalEvent from 'src/cores/global_events';
import { Player } from 'src/cores/player/init';
import { PitchDetectorCore } from 'src/cores/pitch_detector/init';
import './PlayerPitchDetector.scss';

export default {
  name: 'PlayerPitchDetector',
  emits: ['microphone-change'],

  setup(_props, { emit }) {
    const minNote = 40;
    const maxNote = 100;
    const railHeight = 3;
    const keyWidth = 40;
    const totalDuration = ref(211);
    const currentTime = ref(0);
    const judgements = ref<JudgementNode[]>([]);
    const ignoreOctaves = ref(true);
    let animationFrameId: number;
    let pitchDetector: PitchDetectorCore | null = null;
    const currentDetectedNote = ref<number | null>(null);
    const currentBaseNote = ref<number | null>(null);
    const showJudgement = ref(false);
    const MIC_DELAY_COMPENSATION = 1.0;

    const initializePitchDetector = () => {
      pitchDetector = new PitchDetectorCore((currentNote) => {
        if (currentNote) {
          currentDetectedNote.value = currentNote.noteNumber;
          currentBaseNote.value = currentNote.noteNumber % 12;
          checkForHits(currentNote.noteNumber);
        } else {
          currentDetectedNote.value = null;
          currentBaseNote.value = null;
        }
      }, active => emit('microphone-change', active));
    };

    // Get all octave equivalents of a note
    const getAllOctaveNotes = (noteNumber: number): number[] => {
      const baseNote = noteNumber % 12;
      const notes: number[] = [];
      for (let n = baseNote; n <= maxNote; n += 12) {
        if (n >= minNote) {
          notes.push(n);
        }
      }
      return notes;
    };

    const checkForHits = (noteNumber: number) => {
      const currentTime = Player.instance().getCurrentTime();
      const startCheckTime = Math.max(0, currentTime - MIC_DELAY_COMPENSATION);
      const endCheckTime = currentTime;

      const notesToCheck = ignoreOctaves.value
        ? getAllOctaveNotes(noteNumber)
        : [noteNumber];

      judgements.value = judgements.value.map(node => {
        // Check if note matches and is in the time window (current time to 1 second behind)
        if (notesToCheck.includes(node.n) &&
          ((node.s >= startCheckTime && node.s <= endCheckTime) ||
            (node.e >= startCheckTime && node.e <= endCheckTime) ||
            (node.s <= startCheckTime && node.e >= endCheckTime)) &&
          !node.hit) {
          return { ...node, hit: true };
        }
        return node;
      });
    };

    const hasNodes = computed(() => {
      return judgements.value.length > 0;
    });

    const scanBarPosition = computed(() => {
      if (totalDuration.value <= 0) return 0;
      return (currentTime.value / totalDuration.value) * 100;
    });

    // Calculate completion percentage
    const completionPercentage = computed(() => {
      if (judgements.value.length === 0) return 0;
      const hitCount = judgements.value.filter(node => node.hit).length;
      const percentage = Math.round((hitCount / judgements.value.length) * 100);
      Player.instance().setScore(percentage);
      return percentage
    });

    const updateCurrentTime = () => {
      currentTime.value = Player.instance().getCurrentTime();
      animationFrameId = requestAnimationFrame(updateCurrentTime);
    };

    const loadJudgements = async (song: Song) => {
      try {
        if (!song) return;
        removeJudgements();
        let judgementsData: JudgementNode[] = await JudgementParser.getJudgementsFromSong(song);
        // Initialize hit property to false for all nodes
        judgementsData = judgementsData.map(node => ({ ...node, hit: false }));
        judgements.value = judgementsData as JudgementNode[];
        let duration = Player.instance().getDuration();
        totalDuration.value = duration;

        if (judgements.value.length > 0) {
          updateCurrentTime();
          startPitchDetection();
        }
      } catch (error) {
        console.error('Error loading judgements:', error);
      }
    };

    const startPitchDetection = async () => {
      if (!pitchDetector) {
        initializePitchDetector();
      }
      try {
        await pitchDetector?.startDetection();
      } catch (error) {
        console.error('Failed to start pitch detection:', error);
      }
    };

    const stopPitchDetection = () => {
      pitchDetector?.stopDetection();
      currentDetectedNote.value = null;
      currentBaseNote.value = null;
    };

    const removeJudgements = () => {
      judgements.value = [];
      totalDuration.value = 0;
      currentTime.value = 0;
      cancelAnimationFrame(animationFrameId);
      stopPitchDetection();
    };

    onMounted(() => {
      initializePitchDetector();
      globalEvent.on('player_song_played', (event) => {
        loadJudgements(event.song);
      });
      globalEvent.on('player_song_stopped', removeJudgements);
      globalEvent.on('player_toggle_judgement', (event) => {
        console.log('Judgement toggle event:', event);
        showJudgement.value = event.show;
      });
    });

    onUnmounted(() => {
      removeJudgements();
      globalEvent.off('player_song_played', (event) => {
        loadJudgements(event.song);
      });
      globalEvent.off('player_song_stopped', removeJudgements);
      globalEvent.off('player_toggle_judgement');
      cancelAnimationFrame(animationFrameId);
      stopPitchDetection();
    });

    const isBlackKey = (noteNumber: number): boolean => {
      const noteClass = noteNumber % 12;
      return [1, 3, 6, 8, 10].includes(noteClass);
    };

    const rails = computed(() => {
      const result: PianoKey[] = [];

      for (let i = maxNote; i >= minNote; i--) {
        result.push({
          isBlack: isBlackKey(i),
          noteNumber: i,
          nodes: []
        });
      }

      if (judgements.value.length > 0) {
        judgements.value.forEach(judgement => {
          if (judgement.n >= minNote && judgement.n <= maxNote) {
            const railIndex = maxNote - judgement.n;
            if (railIndex >= 0 && railIndex < result.length) {
              result[railIndex].nodes.push({
                n: judgement.n,
                s: judgement.s,
                e: judgement.e,
                hit: judgement.hit
              });
            }
          }
        });
      }

      return result;
    });

    const calculateNodePosition = (startTime: number): number => {
      return (startTime / totalDuration.value) * 100;
    };

    const calculateNodeWidth = (startTime: number, endTime: number): number => {
      const duration = endTime - startTime;
      return (duration / totalDuration.value) * 100;
    };

    const isNoteActive = (noteNumber: number): boolean => {
      if (!currentBaseNote.value) return false;
      return ignoreOctaves.value
        ? (noteNumber % 12) === currentBaseNote.value
        : noteNumber === currentDetectedNote.value;
    };

    const isNodeActive = (node: JudgementNode, railNoteNumber: number): boolean => {
      const currentTimeValue = currentTime.value;
      const isInTimeRange =
        (currentTimeValue >= node.s && currentTimeValue <= node.e) ||
        (currentTimeValue >= node.s - MIC_DELAY_COMPENSATION && currentTimeValue <= node.e);

      const isNoteMatch = ignoreOctaves.value
        ? (railNoteNumber % 12) === currentBaseNote.value
        : railNoteNumber === currentDetectedNote.value;

      return isInTimeRange && isNoteMatch;
    };

    return {
      rails,
      railHeight,
      keyWidth,
      totalDuration,
      hasNodes,
      scanBarPosition,
      completionPercentage,
      ignoreOctaves,
      calculateNodePosition,
      calculateNodeWidth,
      isNoteActive,
      isNodeActive,
      showJudgement
    };
  }
};
</script>
