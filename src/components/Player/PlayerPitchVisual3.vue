<template>
  <div
    v-show="show && judgements.length > 0"
    ref="canvasHost"
    class="player-pitch-detector player-pitch-detector--visual3"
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
import type { LyricNode } from "src/cores/player/parsers/lyricParser";
import { Player } from "src/cores/player/init";
import "./PlayerPitchDetector.scss";

interface JudgementChunk {
  start: number;
  end: number;
  nodes: JudgementNode[];
}

interface PitchSample {
  time: number;
  note: number;
}

const props = defineProps<{
  show: boolean;
  judgements: JudgementNode[];
  lyricNodes: LyricNode[];
  totalDuration: number;
  completion: number;
  detectedNote: number | null;
  dataVersion: number;
}>();

const { t, locale } = useI18n();
const canvasHost = ref<HTMLDivElement>();
const player = Player.instance();

const MIN_NOTE = 40;
const MAX_NOTE = 95;
const KEY_WIDTH = 38;
const TARGET_RAILS_HEIGHT = 180;
const LYRIC_AREA_HEIGHT = 28;
const LYRIC_FONT_SIZE = 13;
const CHUNK_TARGET_SECONDS = 8;
const PHRASE_GAP_SECONDS = 1.5;
const CHUNK_MIN_BEFORE_GAP_SPLIT = 3;
const CHUNK_PAD_SECONDS = 0.25;
const MIN_CHUNK_DURATION = 1.5;
const TRACE_SAMPLE_INTERVAL = 0.04;
const TRACE_CONNECT_GAP = 0.2;
const BLACK_KEY_OFFSETS = new Set([1, 3, 6, 8, 10]);

let minNote = 60;
let maxNote = 74;
let railHeight = 12;
let railsHeight = 180;
let chunks: JudgementChunk[] = [];
let lastChunkIndex = -1;
let lastSampleTime = -Infinity;
let pitchTrace: PitchSample[] = [];

let stage: Konva.Stage | undefined;
let gridLayer: Konva.Layer | undefined;
let activeLayer: Konva.Layer | undefined;
let resizeObserver: ResizeObserver | undefined;
let animationFrame = 0;
let alive = false;

function computeRange() {
  if (props.judgements.length === 0) {
    minNote = 60;
    maxNote = 74;
  } else {
    let min = MAX_NOTE;
    let max = MIN_NOTE;

    for (const node of props.judgements) {
      if (node.n < min) {
        min = node.n;
      }

      if (node.n > max) {
        max = node.n;
      }
    }

    min = Math.max(MIN_NOTE, min - 1);
    max = Math.min(MAX_NOTE, max + 1);

    const minSpan = 14;

    if (max - min < minSpan) {
      const extra = minSpan - (max - min);
      const padBottom = Math.floor(extra / 2);
      const padTop = extra - padBottom;
      min = Math.max(MIN_NOTE, min - padBottom);
      max = Math.min(MAX_NOTE, max + padTop);
    }

    minNote = min;
    maxNote = max;
  }

  const count = maxNote - minNote + 1;
  railHeight = Math.max(
    6,
    Math.min(14, Math.floor(TARGET_RAILS_HEIGHT / count)),
  );
  railsHeight = count * railHeight;
}

function buildChunks() {
  chunks = [];
  lastChunkIndex = -1;
  lastSampleTime = -Infinity;
  pitchTrace = [];

  if (props.judgements.length === 0) {
    return;
  }

  const sorted = [...props.judgements].sort(
    (a, b) => a.s - b.s,
  );
  const firstNode = sorted[0];

  if (!firstNode) {
    return;
  }

  let currentNodes: JudgementNode[] = [firstNode];
  let firstStart = firstNode.s;
  let lastEnd = firstNode.e;

  for (let i = 1; i < sorted.length; i++) {
    const node = sorted[i];

    if (!node) {
      continue;
    }

    const gap = node.s - lastEnd;
    const currentSpan = lastEnd - firstStart;
    const nextSpan = Math.max(lastEnd, node.e) - firstStart;

    const exceedsTarget = nextSpan > CHUNK_TARGET_SECONDS;
    const naturalRest =
      gap >= PHRASE_GAP_SECONDS &&
      currentSpan >= CHUNK_MIN_BEFORE_GAP_SPLIT;
    const longBreak = gap >= PHRASE_GAP_SECONDS * 2;

    if (exceedsTarget || naturalRest || longBreak) {
      chunks.push({
        start: firstStart,
        end: lastEnd,
        nodes: currentNodes,
      });

      currentNodes = [node];
      firstStart = node.s;
      lastEnd = node.e;
    } else {
      currentNodes.push(node);

      if (node.e > lastEnd) {
        lastEnd = node.e;
      }
    }
  }

  chunks.push({
    start: firstStart,
    end: lastEnd,
    nodes: currentNodes,
  });

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];

    if (!chunk) {
      continue;
    }

    const rawStart = chunk.start;
    const rawEnd = Math.max(
      chunk.end,
      rawStart + MIN_CHUNK_DURATION,
    );
    const prevChunk = i > 0 ? chunks[i - 1] : undefined;
    const nextChunk =
      i + 1 < chunks.length ? chunks[i + 1] : undefined;
    const prevBound = prevChunk ? prevChunk.end : 0;
    const nextBound = nextChunk
      ? nextChunk.start
      : Math.max(
          props.totalDuration,
          rawEnd + CHUNK_PAD_SECONDS,
        );

    const paddedStart = Math.max(
      prevBound,
      rawStart - CHUNK_PAD_SECONDS,
    );
    const paddedEnd = Math.min(
      nextBound,
      rawEnd + CHUNK_PAD_SECONDS,
    );

    chunk.start = paddedStart;
    chunk.end =
      paddedEnd > paddedStart + 0.05
        ? paddedEnd
        : Math.max(rawEnd, paddedStart + 0.1);
  }
}

function findActiveChunkIndex(time: number): number {
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];

    if (chunk && time < chunk.end) {
      return i;
    }
  }

  return chunks.length - 1;
}

function foldNoteIntoRange(note: number): number {
  let folded = note;

  while (folded < minNote) {
    folded += 12;
  }

  while (folded > maxNote) {
    folded -= 12;
  }

  return Math.max(minNote, Math.min(maxNote, folded));
}

function drawFrame() {
  if (!stage || !activeLayer || !props.totalDuration) {
    return;
  }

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

  computeRange();
  buildChunks();
  const stageHeight = railsHeight + LYRIC_AREA_HEIGHT;
  stage.size({ width, height: stageHeight });
  gridLayer.destroyChildren();
  activeLayer.destroyChildren();

  gridLayer.add(
    new Konva.Shape({
      listening: false,

      sceneFunc(context) {
        context.fillStyle = "rgba(17, 18, 22, 0.88)";
        context.fillRect(
          KEY_WIDTH,
          0,
          width - KEY_WIDTH,
          railsHeight,
        );

        for (let note = maxNote; note >= minNote; note--) {
          const y = (maxNote - note) * railHeight;
          const isBlack = BLACK_KEY_OFFSETS.has(note % 12);

          context.fillStyle = isBlack ? "#1b1c21" : "#f4f2ed";
          context.fillRect(0, y, KEY_WIDTH, railHeight);

          context.fillStyle = "#2f3138";
          context.fillRect(0, y + railHeight - 1, KEY_WIDTH, 1);

          context.fillStyle = isBlack
            ? "rgba(25, 26, 32, 0.88)"
            : "rgba(21, 22, 27, 0.88)";
          context.fillRect(
            KEY_WIDTH,
            y,
            width - KEY_WIDTH,
            railHeight,
          );

          context.fillStyle = "rgba(255, 255, 255, 0.06)";
          context.fillRect(KEY_WIDTH, y, width - KEY_WIDTH, 1);
        }

        context.fillStyle = "rgba(22, 23, 27, 0.94)";
        context.fillRect(
          0,
          railsHeight,
          width,
          LYRIC_AREA_HEIGHT,
        );

        context.fillStyle = "#2f3138";
        context.fillRect(0, railsHeight, width, 1);
      },
    }),
  );

  const trackWidth = Math.max(1, width - KEY_WIDTH);

  activeLayer.add(
    new Konva.Shape({
      listening: false,

      sceneFunc(context) {
        if (chunks.length === 0) {
          return;
        }

        const time = player.getCurrentTime();
        const chunkIndex = findActiveChunkIndex(time);
        const chunk = chunks[chunkIndex];

        if (!chunk) {
          return;
        }

        const chunkDuration = Math.max(
          0.01,
          chunk.end - chunk.start,
        );
        const scanProgress = Math.max(
          0,
          Math.min(1, (time - chunk.start) / chunkDuration),
        );
        const scanX = KEY_WIDTH + scanProgress * trackWidth;

        if (
          chunkIndex !== lastChunkIndex ||
          time < lastSampleTime - 0.25
        ) {
          pitchTrace = [];
          lastChunkIndex = chunkIndex;
          lastSampleTime = -Infinity;
        }

        if (
          props.detectedNote !== null &&
          time >= chunk.start &&
          time <= chunk.end &&
          time >= lastSampleTime + TRACE_SAMPLE_INTERVAL
        ) {
          pitchTrace.push({
            time,
            note: foldNoteIntoRange(props.detectedNote),
          });
          lastSampleTime = time;
        }

        const timeToX = (tSec: number) => {
          return (
            KEY_WIDTH +
            ((tSec - chunk.start) / chunkDuration) * trackWidth
          );
        };

        // 1. Stationary judgement notes for the snapped chunk
        context.save();
        context.beginPath();
        context.rect(KEY_WIDTH, 0, trackWidth, railsHeight);
        context.clip();

        const barExtra = Math.min(
          4,
          Math.floor(railHeight * 0.3),
        );
        const nodeHeight = railHeight + barExtra * 2;

        for (const node of chunk.nodes) {
          if (node.n < minNote || node.n > maxNote) {
            continue;
          }

          const x = timeToX(node.s);
          const endX = timeToX(node.e);
          const nodeWidth = Math.max(6, endX - x);
          const y = Math.max(
            0,
            Math.min(
              railsHeight - nodeHeight,
              (maxNote - node.n) * railHeight - barExtra,
            ),
          );

          const isActive = time >= node.s && time <= node.e;
          const fillRatio = !node.hit
            ? 0
            : time >= node.e
              ? 1
              : Math.max(
                  0,
                  Math.min(
                    1,
                    (time - node.s) /
                      Math.max(0.01, node.e - node.s),
                  ),
                );

          context.fillStyle = "#292b30";
          context.fillRect(x, y, nodeWidth, nodeHeight);

          if (fillRatio > 0) {
            context.fillStyle = "#d3f28a";
            context.fillRect(
              x,
              y,
              Math.max(4, nodeWidth * fillRatio),
              nodeHeight,
            );
          }

          context.strokeStyle = isActive
            ? "#ffffff"
            : node.hit
              ? "#d3f28a"
              : "#454750";
          context.lineWidth = isActive ? 2 : 1;
          context.strokeRect(
            x + 0.5,
            y + 0.5,
            Math.max(1, nodeWidth - 1),
            Math.max(1, nodeHeight - 1),
          );
        }

        // 2. Vocal pitch trace left behind as the scan bar sweeps
        if (pitchTrace.length > 0) {
          context.strokeStyle = "rgba(211, 242, 138, 0.75)";
          context.fillStyle = "rgba(211, 242, 138, 0.75)";
          context.lineWidth = 2;

          for (let i = 0; i < pitchTrace.length; i++) {
            const sample = pitchTrace[i];

            if (!sample) {
              continue;
            }

            const sx = timeToX(sample.time);
            const sy =
              (maxNote - sample.note) * railHeight +
              railHeight / 2;

            if (i > 0) {
              const prev = pitchTrace[i - 1];

              if (
                prev &&
                sample.time - prev.time <= TRACE_CONNECT_GAP
              ) {
                const px = timeToX(prev.time);
                const py =
                  (maxNote - prev.note) * railHeight +
                  railHeight / 2;

                context.beginPath();
                context.moveTo(px, py);
                context.lineTo(sx, sy);
                context.stroke();
                continue;
              }
            }

            context.beginPath();
            context.arc(sx, sy, 2, 0, Math.PI * 2);
            context.fill();
          }
        }

        // 3. Sweeping vertical scan bar
        context.strokeStyle = "#d3f28a";
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(scanX, 0);
        context.lineTo(scanX, railsHeight);
        context.stroke();

        // 4. Live vocal pitch indicator dot on scan bar
        if (props.detectedNote !== null) {
          const folded = foldNoteIntoRange(props.detectedNote);
          const pitchY =
            (maxNote - folded) * railHeight + railHeight / 2;

          context.beginPath();
          context.arc(scanX, pitchY, 6, 0, Math.PI * 2);
          context.fillStyle = "#ffffff";
          context.fill();
          context.strokeStyle = "#d3f28a";
          context.lineWidth = 2;
          context.stroke();
        }

        context.restore();

        // 5. Top-left chunk page badge
        const pageLabel = `${chunkIndex + 1} / ${chunks.length}`;
        context.font =
          "600 11px Inter, -apple-system, BlinkMacSystemFont, sans-serif";
        const pageTextWidth =
          context.measureText(pageLabel).width;
        const pageW = pageTextWidth + 14;
        const pageH = 20;
        const pageX = KEY_WIDTH + 10;
        const pageY = 8;

        context.fillStyle = "rgba(25, 26, 32, 0.85)";
        context.fillRect(pageX, pageY, pageW, pageH);
        context.strokeStyle = "rgba(255, 255, 255, 0.16)";
        context.lineWidth = 1;
        context.strokeRect(
          pageX + 0.5,
          pageY + 0.5,
          pageW - 1,
          pageH - 1,
        );
        context.fillStyle = "#c8c9d0";
        context.textBaseline = "middle";
        context.textAlign = "left";
        context.fillText(
          pageLabel,
          pageX + 7,
          pageY + pageH / 2,
        );

        // 6. Top-right completion badge
        const scoreLabel = t("player.pitch_guide.completion", {
          completion: props.completion,
        });
        context.font =
          "600 12px Inter, -apple-system, BlinkMacSystemFont, sans-serif";
        const badgeTextWidth =
          context.measureText(scoreLabel).width;
        const badgeW = badgeTextWidth + 16;
        const badgeH = 22;
        const badgeX = width - badgeW - 10;
        const badgeY = 8;

        context.fillStyle = "rgba(60, 73, 48, 0.92)";
        context.fillRect(badgeX, badgeY, badgeW, badgeH);
        context.strokeStyle = "rgba(211, 242, 138, 0.5)";
        context.lineWidth = 1;
        context.strokeRect(
          badgeX + 0.5,
          badgeY + 0.5,
          badgeW - 1,
          badgeH - 1,
        );
        context.fillStyle = "#d3f28a";
        context.textBaseline = "middle";
        context.textAlign = "left";
        context.fillText(
          scoreLabel,
          badgeX + 8,
          badgeY + badgeH / 2,
        );

        // 7. Bottom synced lyric strip for the snapped chunk
        context.save();
        context.beginPath();
        context.rect(
          KEY_WIDTH,
          railsHeight + 1,
          trackWidth,
          LYRIC_AREA_HEIGHT - 1,
        );
        context.clip();

        context.strokeStyle = "rgba(211, 242, 138, 0.3)";
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(scanX, railsHeight + 4);
        context.lineTo(
          scanX,
          railsHeight + LYRIC_AREA_HEIGHT - 4,
        );
        context.stroke();

        context.font = `700 ${LYRIC_FONT_SIZE}px Inter, -apple-system, BlinkMacSystemFont, sans-serif`;
        context.textBaseline = "middle";
        context.textAlign = "left";

        const lyricCenterY = railsHeight + LYRIC_AREA_HEIGHT / 2;
        let lastRightX = -Infinity;

        for (const lyric of props.lyricNodes) {
          if (
            lyric.s < chunk.start - 0.15 ||
            lyric.s > chunk.end
          ) {
            continue;
          }

          const hasWhitespaceSuffix = Boolean(
            lyric.sf && /^\s+$/u.test(lyric.sf),
          );
          const hasWhitespacePrefix = Boolean(
            lyric.pf && /^\s+$/u.test(lyric.pf),
          );
          const prefix =
            lyric.pf && !hasWhitespacePrefix ? lyric.pf : "";
          const suffix =
            lyric.sf && !hasWhitespaceSuffix ? lyric.sf : "";
          const word = `${prefix}${lyric.t}${suffix}`;

          if (!word) {
            continue;
          }

          const wordWidth = context.measureText(word).width;
          const idealX = timeToX(lyric.s);
          const drawX = Math.max(idealX, lastRightX + 2);
          lastRightX =
            drawX +
            wordWidth +
            (hasWhitespaceSuffix ? 4 : 0);

          if (drawX > width || drawX + wordWidth < KEY_WIDTH) {
            continue;
          }

          const progress =
            time <= lyric.s
              ? 0
              : time >= lyric.e
                ? 1
                : (time - lyric.s) /
                  Math.max(0.01, lyric.e - lyric.s);

          context.fillStyle = "#b7b8be";
          context.fillText(word, drawX, lyricCenterY);

          if (progress > 0) {
            context.save();
            context.beginPath();
            context.rect(
              drawX,
              railsHeight,
              wordWidth * progress,
              LYRIC_AREA_HEIGHT,
            );
            context.clip();
            context.fillStyle = "#d3f28a";
            context.fillText(word, drawX, lyricCenterY);
            context.restore();
          }
        }

        context.restore();
      },
    }),
  );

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

  stage = new Konva.Stage({
    container: canvasHost.value,
    width: window.innerWidth,
    height: TARGET_RAILS_HEIGHT + LYRIC_AREA_HEIGHT,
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
