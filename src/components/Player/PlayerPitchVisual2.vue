<template>
  <div
    v-show="show && judgements.length > 0"
    ref="canvasHost"
    class="player-pitch-detector player-pitch-detector--visual2"
    role="img"
    :aria-label="
      t('player.pitch_guide.description', { completion })
    "
  ></div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import Konva from "konva";
import type { JudgementNode } from "src/cores/player/parsers/judgementParser";
import { Player } from "src/cores/player/init";
import "./PlayerPitchDetector.scss";

const props = defineProps<{
  show: boolean;
  judgements: JudgementNode[];
  totalDuration: number;
  completion: number;
  detectedNote: number | null;
  dataVersion: number;
}>();

const { t, locale } = useI18n();
const canvasHost = ref<HTMLDivElement>();
const player = Player.instance();

const MIN_NOTE = 40; // E2
const MAX_NOTE = 95; // B6
const RAIL_HEIGHT = 3;
const KEY_WIDTH = 40;
const RAILS_HEIGHT =
  (MAX_NOTE - MIN_NOTE + 1) * RAIL_HEIGHT;
const HEIGHT = RAILS_HEIGHT + 30;
const BLACK_KEY_OFFSETS = new Set([1, 3, 6, 8, 10]);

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

const matchesPitch = (note: number) => {
  return (
    props.detectedNote !== null &&
    note % 12 === props.detectedNote % 12
  );
};

function drawFrame() {
  if (!stage || !activeLayer || !props.totalDuration) {
    return;
  }

  const time = player.getCurrentTime();
  const trackWidth = Math.max(1, stage.width() - KEY_WIDTH);
  const x =
    KEY_WIDTH +
    Math.max(0, Math.min(1, time / props.totalDuration)) *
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
      completion: props.completion,
    }),
  );
  activeLayer.draw();
}

function animate() {
  animationFrame = 0;

  if (!alive || !props.show || props.judgements.length === 0) {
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
          const black = BLACK_KEY_OFFSETS.has(note % 12);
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

  for (const node of props.judgements) {
    if (
      props.totalDuration <= 0 ||
      node.s >= props.totalDuration
    ) {
      continue;
    }

    const start = Math.max(0, node.s);
    const end = Math.min(props.totalDuration, node.e);
    const rect = new Konva.Rect({
      x: KEY_WIDTH + (start / props.totalDuration) * trackWidth,
      y: (MAX_NOTE - node.n) * RAIL_HEIGHT,
      width: Math.max(
        1,
        ((end - start) / props.totalDuration) * trackWidth,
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
      if (
        props.detectedNote === null ||
        props.totalDuration <= 0
      ) {
        return;
      }

      const x =
        KEY_WIDTH +
        Math.max(
          0,
          Math.min(
            1,
            player.getCurrentTime() / props.totalDuration,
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

watch(
  [() => props.show, () => props.dataVersion],
  () => {
    cancelAnimationFrame(animationFrame);
    rebuildCanvas();
    animate();
  },
);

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

  rebuildCanvas();
  animate();
});

onBeforeUnmount(() => {
  alive = false;
  cancelAnimationFrame(animationFrame);
  animationFrame = 0;
  resizeObserver?.disconnect();
  stage?.destroy();
});
</script>
