<template>
  <PlayerPitchVisual1
    v-if="visualMode === 'visual1'"
    :show="showJudgement"
    :judgements="judgements"
    :lyric-nodes="lyricNodes"
    :total-duration="totalDuration"
    :completion="completion"
    :detected-note="detectedNote"
    :data-version="dataVersion"
  />
  <PlayerPitchVisual3
    v-else-if="visualMode === 'visual3'"
    :show="showJudgement"
    :judgements="judgements"
    :lyric-nodes="lyricNodes"
    :total-duration="totalDuration"
    :completion="completion"
    :detected-note="detectedNote"
    :data-version="dataVersion"
  />
  <PlayerPitchVisual2
    v-else
    :show="showJudgement"
    :judgements="judgements"
    :total-duration="totalDuration"
    :completion="completion"
    :detected-note="detectedNote"
    :data-version="dataVersion"
  />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef } from "vue";
import {
  JudgementParser,
  type JudgementNode,
} from "src/cores/player/parsers/judgementParser";
import {
  LyricParser,
  type LyricNode,
} from "src/cores/player/parsers/lyricParser";
import type { Song } from "src/cores/player/obj/song";
import globalEvent from "src/cores/global_events";
import { Player } from "src/cores/player/init";
import { JudgementCuePlayer } from "src/cores/player/judgementCue";
import { PitchDetectorCore } from "src/cores/pitch_detector/init";
import {
  SettingsManager,
  type JudgementVisual,
} from "src/cores/managers/settings_manager";
import PlayerPitchVisual1 from "./PlayerPitchVisual1.vue";
import PlayerPitchVisual2 from "./PlayerPitchVisual2.vue";
import PlayerPitchVisual3 from "./PlayerPitchVisual3.vue";

const emit = defineEmits<{
  "microphone-change": [active: boolean];
}>();

const MIN_NOTE = 0;
const MAX_NOTE = 127;
const MIC_DELAY = 1;

const player = Player.instance();
const cuePlayer = new JudgementCuePlayer(
  () => player.getCurrentTime(),
  () => player.isPaused(),
);

const showJudgement = ref(false);
const completion = ref(0);
const totalDuration = ref(0);
const detectedNote = ref<number | null>(null);
const dataVersion = ref(0);
const visualMode = ref<JudgementVisual>(
  SettingsManager.instance().getJudgementVisual(),
);
const judgements = shallowRef<JudgementNode[]>([]);
const lyricNodes = shallowRef<LyricNode[]>([]);
const skippedJudgements = new Set<JudgementNode>();

let loadVersion = 0;
let alive = false;

const inRange = (note: number) => {
  return (
    Number.isInteger(note) &&
    note >= MIN_NOTE &&
    note <= MAX_NOTE
  );
};

// 12-tone equal temperament (7 semitones + 5 half steps)
const matchesPitch = (note: number) => {
  return (
    detectedNote.value !== null &&
    note % 12 === detectedNote.value % 12
  );
};

function updateCompletion() {
  const nodes = judgements.value;
  const score = nodes.length
    ? Math.round(
        (nodes.filter((node) => node.hit).length /
          nodes.length) *
          100,
      )
    : 0;

  if (completion.value !== score) {
    completion.value = score;
    player.setScore(score);
  }
}

const pitchDetector = new PitchDetectorCore(
  (currentNote) => {
    const note = currentNote?.noteNumber;
    detectedNote.value = inRange(note) ? note : null;

    if (detectedNote.value === null || player.isPaused()) {
      return;
    }

    const time = player.getCurrentTime();
    let changed = false;

    for (const node of judgements.value) {
      if (
        !node.hit &&
        !skippedJudgements.has(node) &&
        matchesPitch(node.n) &&
        node.s <= time &&
        node.e >= Math.max(0, time - MIC_DELAY)
      ) {
        node.hit = true;
        changed = true;
      }
    }

    if (changed) {
      updateCompletion();
    }
  },
  (active) => emit("microphone-change", active),
);

function clearJudgements() {
  loadVersion++;
  skippedJudgements.clear();
  judgements.value = [];
  lyricNodes.value = [];
  totalDuration.value = 0;
  detectedNote.value = null;
  dataVersion.value++;
  cuePlayer.setNotes([]);
  pitchDetector.stopDetection();
}

async function loadJudgements(song: Song | null) {
  clearJudgements();

  if (!song) {
    return;
  }

  const version = loadVersion;
  visualMode.value =
    SettingsManager.instance().getJudgementVisual();

  try {
    const [nodes, parsedLyrics] = await Promise.all([
      JudgementParser.getJudgementsFromSong(song),
      song.getLyricPath()
        ? LyricParser.parseLyricFramesFromSong(song).catch(
            () => ({ lyricGroups: [], frames: [] }),
          )
        : Promise.resolve({ lyricGroups: [], frames: [] }),
    ]);

    if (!alive || version !== loadVersion) {
      return;
    }

    judgements.value = nodes
      .filter(
        (node) =>
          inRange(node.n) &&
          Number.isFinite(node.s) &&
          Number.isFinite(node.e) &&
          node.e >= node.s &&
          node.e >= 0,
      )
      .map((node) => ({ ...node, hit: false }));

    lyricNodes.value = parsedLyrics.lyricGroups
      .flat()
      .filter(
        (node) =>
          typeof node.t === "string" &&
          Number.isFinite(node.s) &&
          Number.isFinite(node.e),
      )
      .sort((a, b) => a.s - b.s);

    totalDuration.value = player.getDuration();
    completion.value = 0;
    player.setScore(0);
    dataVersion.value++;
    cuePlayer.setNotes(judgements.value);

    if (judgements.value.length > 0) {
      await pitchDetector.startDetection();
    }
  } catch (error) {
    console.error("Failed to load pitch guide:", error);
  }
}

const onSongPlayed = (event: { song: Song | null }) => {
  void loadJudgements(event.song);
};

const onToggle = (event: { show: boolean }) => {
  visualMode.value =
    SettingsManager.instance().getJudgementVisual();
  showJudgement.value = event.show;
};

const onToggleCue = (event: { enabled: boolean }) => {
  const volume =
    SettingsManager.instance().getPianoCueVolume();
  const instrument =
    SettingsManager.instance().getPianoCueInstrument();
  cuePlayer.setVolume(volume);
  cuePlayer.setInstrument(instrument);
  cuePlayer.setEnabled(event.enabled);
};

const onPianoCueInstrumentChanged = (event: {
  instrument: string;
}) => {
  cuePlayer.setInstrument(event.instrument);
};

const onSoundfontChanged = () => {
  cuePlayer.reloadSoundfont();
};

const onSongSeeked = ({
  previousTime,
  time,
}: {
  previousTime: number;
  time: number;
}) => {
  if (judgements.value.length === 0) {
    return;
  }

  let changed = false;

  if (time < previousTime) {
    for (const node of judgements.value) {
      if (node.e > time) {
        if (node.hit) {
          node.hit = false;
          changed = true;
        }

        skippedJudgements.delete(node);
      }
    }
  } else if (time > previousTime) {
    for (const node of judgements.value) {
      if (!node.hit && node.s < time) {
        skippedJudgements.add(node);
      }
    }
  }

  if (changed) {
    updateCompletion();
  }

  dataVersion.value++;
};

onMounted(() => {
  alive = true;
  globalEvent.on("player_song_played", onSongPlayed);
  globalEvent.on("player_song_stopped", clearJudgements);
  globalEvent.on("player_toggle_judgement", onToggle);
  globalEvent.on("player_song_seeked", onSongSeeked);
  globalEvent.on(
    "player_toggle_judgement_cue",
    onToggleCue,
  );
  globalEvent.on(
    "player_piano_cue_instrument_changed",
    onPianoCueInstrumentChanged,
  );
  globalEvent.on(
    "player_soundfont_changed",
    onSoundfontChanged,
  );
  void loadJudgements(player.getPlayingSong());
});

onBeforeUnmount(() => {
  alive = false;
  clearJudgements();
  cuePlayer.dispose();
  globalEvent.off("player_song_played", onSongPlayed);
  globalEvent.off("player_song_stopped", clearJudgements);
  globalEvent.off("player_toggle_judgement", onToggle);
  globalEvent.off("player_song_seeked", onSongSeeked);
  globalEvent.off(
    "player_toggle_judgement_cue",
    onToggleCue,
  );
  globalEvent.off(
    "player_piano_cue_instrument_changed",
    onPianoCueInstrumentChanged,
  );
  globalEvent.off(
    "player_soundfont_changed",
    onSoundfontChanged,
  );
});
</script>
