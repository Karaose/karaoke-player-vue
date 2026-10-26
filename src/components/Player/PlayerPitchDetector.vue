<template>
  <div
    v-show="showJudgement && hasNodes"
    ref="canvasHost"
    class="player-pitch-detector"
    role="img"
    :aria-label="
      t('player.pitch_guide.description', { completion })
    "
  ></div>
</template>

<script setup lang="ts">
import {
  onMounted,
  onBeforeUnmount,
  ref,
  watch,
} from "vue";
import { useI18n } from "vue-i18n";
import Konva from "konva";
import {
  JudgementParser,
  type JudgementNode,
} from "src/cores/player/parsers/judgementParser";
import type { Song } from "src/cores/player/obj/song";
import globalEvent from "src/cores/global_events";
import { Player } from "src/cores/player/init";
import { PitchDetectorCore } from "src/cores/pitch_detector/init";
import "./PlayerPitchDetector.scss";

const emit = defineEmits<{
  "microphone-change": [active: boolean];
}>();

const { t, locale } = useI18n();
const canvasHost = ref<HTMLDivElement>();
const showJudgement = ref(false);
const hasNodes = ref(false);
const completion = ref(0);
const MIN_NOTE = 40; // E2
const MAX_NOTE = 95; // B6
const RAIL_HEIGHT = 3;
const KEY_WIDTH = 40;
const RAILS_HEIGHT =
  (MAX_NOTE - MIN_NOTE + 1) * RAIL_HEIGHT;
const HEIGHT = RAILS_HEIGHT + 30;
const MIC_DELAY = 1;

const player = Player.instance();

let judgements: JudgementNode[] = [];
let totalDuration = 0;
let detectedNote: number | null = null;
let stage: Konva.Stage | undefined;
let gridLayer: Konva.Layer | undefined;
let activeLayer: Konva.Layer | undefined;
let scanLine: Konva.Line | undefined;
let activeScan: Konva.Shape | undefined;
let completionText: Konva.Text | undefined;
let targets: {
  judgement: JudgementNode;
  rect: Konva.Rect;
  highlighted: boolean;
}[] = [];
let resizeObserver: ResizeObserver | undefined;
let animationFrame = 0;
let loadVersion = 0;
let alive = false;

let colors = {
  white: "",
  black: "",
  background: "",
  grid: "",
  target: "",
  scan: "",
  active: "",
};

const inRange = (note: number) =>
  Number.isInteger(note) &&
  note >= MIN_NOTE &&
  note <= MAX_NOTE;

// 12-tone equal temperament (7 semitones + 5 half steps)

const matchesPitch = (note: number) => {
  return (
    detectedNote !== null && note % 12 === detectedNote % 12
  );
};

function updateCompletion() {

  const score = judgements.length
    ? Math.round(
        (judgements.filter((node) => node.hit).length /
          judgements.length) *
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
    detectedNote = inRange(note) ? note : null;
    if (detectedNote === null || player.isPaused()) {
      return;
    }
    const time = player.getCurrentTime();
    let changed = false;
    for (const node of judgements) {
      if (
        !node.hit &&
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

function drawFrame() {
  if (!stage || !activeLayer || !totalDuration) {
    return;
  }
  const time = player.getCurrentTime();
  const trackWidth = Math.max(1, stage.width() - KEY_WIDTH);
  const x =
    KEY_WIDTH +
    Math.max(0, Math.min(1, time / totalDuration)) *
      trackWidth;
  scanLine?.points([x, 0, x, RAILS_HEIGHT]);

  for (const target of targets) {
    const node = target.judgement;
    const highlighted = node.hit;

    if (highlighted !== target.highlighted) {
      target.rect.fill(
        highlighted ? colors.white : colors.target,
      );
      target.rect.opacity(highlighted ? 1 : 0.8);
      target.highlighted = highlighted;
    }
  }
  completionText?.text(
    t("player.pitch_guide.completion", {
      completion: completion.value,
    }),
  );
  activeLayer.draw();
}

function animate() {
  animationFrame = 0;
  if (!alive || !showJudgement.value || !hasNodes.value) {
    return;
  }
  drawFrame();
  animationFrame = requestAnimationFrame(animate);
}

function rebuildCanvas() {
  if (
    !stage ||
    !gridLayer ||
    !activeLayer ||
    !canvasHost.value
  ) {
    return;
  }
  const width =
    canvasHost.value.clientWidth || window.innerWidth;
  stage.size({ width, height: HEIGHT });
  gridLayer.destroyChildren();
  activeLayer.destroyChildren();
  targets = [];
  gridLayer.add(
    new Konva.Shape({
      listening: false,

      sceneFunc(context) {
        context.fillStyle = colors.background;
        context.fillRect(
          KEY_WIDTH,
          0,
          width - KEY_WIDTH,
          RAILS_HEIGHT,
        );
        for (
          let note = MAX_NOTE;
          note >= MIN_NOTE;
          note--
        ) {
          const y = (MAX_NOTE - note) * RAIL_HEIGHT;
          const black = [1, 3, 6, 8, 10].includes(
            note % 12,
          );
          context.fillStyle = black
            ? colors.black
            : colors.white;
          context.fillRect(
            0,
            y + (black ? RAIL_HEIGHT * 0.2 : 0),
            KEY_WIDTH,
            black ? RAIL_HEIGHT * 0.6 : RAIL_HEIGHT,
          );
          context.fillStyle = colors.grid;
          context.fillRect(
            KEY_WIDTH,
            y,
            width - KEY_WIDTH,
            1,
          );
        }
      },

    }),
  );
  const trackWidth = Math.max(1, width - KEY_WIDTH);

  for (const node of judgements) {
    if (totalDuration <= 0 || node.s >= totalDuration) {
      continue;
    }
    const start = Math.max(0, node.s);
    const end = Math.min(totalDuration, node.e);
    const rect = new Konva.Rect({
      x: KEY_WIDTH + (start / totalDuration) * trackWidth,
      y: (MAX_NOTE - node.n) * RAIL_HEIGHT,
      width: Math.max(
        1,
        ((end - start) / totalDuration) * trackWidth,
      ),
      height: RAIL_HEIGHT,
      cornerRadius: 2,
      fill: colors.target,
      opacity: 0.8,
      listening: false,
    });

    activeLayer.add(rect);
    targets.push({
      judgement: node,
      rect,
      highlighted: false,
    });
  }

  scanLine = new Konva.Line({
    points: [],
    stroke: colors.scan,
    strokeWidth: 2,
    listening: false,
  });

  activeLayer.add(scanLine);
  activeScan = new Konva.Shape({
    listening: false,

    sceneFunc(context) {
      if (detectedNote === null || totalDuration <= 0) {
        return;
      }
      const x =
        KEY_WIDTH +
        Math.max(
          0,
          Math.min(
            1,
            player.getCurrentTime() / totalDuration,
          ),
        ) *
          trackWidth;
      context.fillStyle = colors.active;
      for (let note = MAX_NOTE; note >= MIN_NOTE; note--) {
        if (matchesPitch(note)) {
          context.fillRect(
            x - 1,
            (MAX_NOTE - note) * RAIL_HEIGHT,
            2,
            RAIL_HEIGHT,
          );
        }
      }
    },

  });
  activeLayer.add(activeScan);
  activeLayer.add(
    new Konva.Rect({
      y: RAILS_HEIGHT,
      width,
      height: 30,
      fill: colors.background,
      listening: false,
    }),
  );
  completionText = new Konva.Text({
    y: RAILS_HEIGHT + 7,
    width,
    fontSize: 14,
    fontFamily: "Arial, sans-serif",
    align: "center",
    fill: colors.white,
    listening: false,
  });
  activeLayer.add(completionText);
  gridLayer.draw();
  drawFrame();
}

function clearJudgements() {
  loadVersion++;
  cancelAnimationFrame(animationFrame);
  animationFrame = 0;
  judgements = [];
  targets = [];
  hasNodes.value = false;
  totalDuration = 0;
  detectedNote = null;
  pitchDetector.stopDetection();
}

async function loadJudgements(song: Song | null) {
  clearJudgements();
  if (!song) {
    return;
  }
  const version = loadVersion;
  try {
    const nodes =
      await JudgementParser.getJudgementsFromSong(song);
    if (!alive || version !== loadVersion) {
      return;
    }

    judgements = nodes
      .filter(
        (node) =>
          inRange(node.n) &&
          Number.isFinite(node.s) &&
          Number.isFinite(node.e) &&
          node.e >= node.s &&
          node.e >= 0,
      )
      .map((node) => ({ ...node, hit: false }));

    totalDuration = player.getDuration();
    completion.value = 0;
    player.setScore(0);
    hasNodes.value = judgements.length > 0;
    rebuildCanvas();

    if (hasNodes.value) {
      animate();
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
  showJudgement.value = event.show;
};

watch(showJudgement, () => {
  cancelAnimationFrame(animationFrame);
  rebuildCanvas();
  animate();
});

watch(locale, drawFrame);

onMounted(() => {
  alive = true;
  if (!canvasHost.value) {
    return;
  }

  const style = getComputedStyle(canvasHost.value);

  const color = (name: string) => {
    return style.getPropertyValue("--pitch-" + name).trim();
  };

  colors = {
    white: color("white"),
    black: color("black"),
    background: color("background"),
    grid: color("grid"),
    target: color("target"),
    scan: color("scan"),
    active: color("active"),
  };

  stage = new Konva.Stage({
    container: canvasHost.value,
    width: window.innerWidth,
    height: HEIGHT,
    listening: false,
  });

  gridLayer = new Konva.Layer({ listening: false });
  activeLayer = new Konva.Layer({ listening: false });
  stage.add(gridLayer, activeLayer);
  resizeObserver = new ResizeObserver(rebuildCanvas);
  resizeObserver.observe(canvasHost.value);

  globalEvent.on("player_song_played", onSongPlayed);
  globalEvent.on("player_song_stopped", clearJudgements);
  globalEvent.on("player_toggle_judgement", onToggle);
  void loadJudgements(player.getPlayingSong());
});

onBeforeUnmount(() => {
  alive = false;
  clearJudgements();

  globalEvent.off("player_song_played", onSongPlayed);
  globalEvent.off("player_song_stopped", clearJudgements);
  globalEvent.off("player_toggle_judgement", onToggle);
  resizeObserver?.disconnect();
  stage?.destroy();
});
</script>
