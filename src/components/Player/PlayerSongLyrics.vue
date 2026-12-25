<template>
  <div
    ref="canvasHost"
    class="song-lyric-display"
    role="img"
    :aria-label="accessibleLyrics"
  ></div>
</template>

<script setup lang="ts">
import "./PlayerSongLyrics.scss";
import {
  onMounted,
  onBeforeUnmount,
  ref,
  watch,
} from "vue";
import { useI18n } from "vue-i18n";
import Konva from "konva";
import { Player } from "src/cores/player/init";
import globalEvent from "src/cores/global_events";
import type { LyricFrame } from "src/cores/player/parsers/lyricParser";
import type {
  LyricNodeGroup,
  Song,
} from "src/cores/player/obj/song";
import { Store } from "src/cores/store";
import { SettingsManager } from "src/cores/managers/settings_manager";
import {
  countdownValue,
  type CountdownMode,
} from "src/cores/player/countdown";

const { t, locale } = useI18n();
const player = Player.instance();
const canvasHost = ref<HTMLDivElement>();
const accessibleLyrics = ref("");
let stage: Konva.Stage | undefined;
let layer: Konva.Layer | undefined;
let resizeObserver: ResizeObserver | undefined;
let animationFrame = 0;
let mounted = false;
let song: Song | null = null;
let frames: LyricFrame[] = [];
let lyricGroups: LyricNodeGroup[] = [];
let frameIndex = 0;
let lastTime = -Infinity;
let showTitle = false;
let inCooldown = false;
let countdown: number | null = null;
let countdownTarget: number | null = null;
let countdownMode: CountdownMode = "seconds";
let topLine: LyricNodeGroup = [];
let bottomLine: LyricNodeGroup = [];
let fontFamily = "Arial, sans-serif";
let unfilledColor = "#ffffff";
let filledColor = "#ff0000";
let renderedNodes: {
  text: Konva.Text;
  node: LyricNodeGroup[number];
  progress: number;
}[] = [];

function resetTimeline() {
  frameIndex = 0;
  lastTime = -Infinity;
  showTitle = false;
  inCooldown = false;
  countdown = null;
  countdownTarget = null;
  topLine = [];
  bottomLine = [];
}

function drawLine(nodes: LyricNodeGroup, y: number): number {
  if (!layer || !stage || nodes.length === 0) {
    return 0;
  }

  const group = new Konva.Group({ listening: false });
  const fontSize = Math.min(
    55,
    Math.max(24, stage.width() * 0.045),
  );
  const hasRuby = nodes.some((node) => Boolean(node.ru));
  const rubyFontSize = Math.max(
    12,
    Math.round(fontSize * 0.42),
  );
  const rubyBand = hasRuby
    ? Math.round(rubyFontSize * 1.25) + 2
    : 0;
  let x = 15;

  for (const node of nodes) {
    const hasWhitespaceSuffix = Boolean(
      node.sf && /^\s+$/u.test(node.sf),
    );
    const hasWhitespacePrefix = Boolean(
      node.pf && /^\s+$/u.test(node.pf),
    );
    const prefix =
      node.pf && !hasWhitespacePrefix ? node.pf : "";
    const suffix =
      node.sf && !hasWhitespaceSuffix ? node.sf : "";
    if (hasWhitespacePrefix) {
      x += 4;
    }

    const displayText = `${prefix}${node.t}${suffix}`;
    const text = new Konva.Text({
      x,
      y: rubyBand + 2,
      text: displayText,
      fontSize,
      fontFamily,
      fontStyle: "bold",
      fill: unfilledColor,
      lineHeight: 1.25,
      wrap: "none",
      listening: false,
    });

    const mainWidth = displayText === " " ? 10 : text.width();
    let slotWidth = mainWidth;

    if (node.ru) {
      const rubyText = new Konva.Text({
        x,
        y: 2,
        text: node.ru,
        fontSize: rubyFontSize,
        fontFamily,
        fontStyle: "bold",
        fill: unfilledColor,
        lineHeight: 1.15,
        wrap: "none",
        listening: false,
      });

      const rubyWidth = rubyText.width();
      slotWidth = Math.max(mainWidth, rubyWidth);
      text.x(x + (slotWidth - mainWidth) / 2);
      rubyText.x(x + (slotWidth - rubyWidth) / 2);

      rubyText.fillLinearGradientStartPoint({ x: 0, y: 0 });
      rubyText.fillLinearGradientEndPoint({
        x: Math.max(1, rubyWidth),
        y: 0,
      });
      group.add(rubyText);
      renderedNodes.push({
        text: rubyText,
        node,
        progress: -1,
      });
    }

    group.add(text);
    text.fillLinearGradientStartPoint({ x: 0, y: 0 });
    text.fillLinearGradientEndPoint({
      x: Math.max(1, mainWidth),
      y: 0,
    });
    renderedNodes.push({ text, node, progress: -1 });
    const trailingSpace = hasWhitespaceSuffix
      ? fontSize * 0.3
      : 0;
    x += slotWidth + 1 + trailingSpace;
  }

  const width = x + 14;
  const height = rubyBand + fontSize * 1.25 + 4;
  group.add(
    new Konva.Rect({
      width,
      height,
      fill: "#0000009c",
      listening: false,
    }),
  );
  group
    .getChildren()
    [group.getChildren().length - 1]?.moveToBottom();
  const scale = Math.min(
    1,
    Math.max(1, stage.width() - 24) / width,
  );
  group.scale({ x: scale, y: scale });
  group.position({
    x: (stage.width() - width * scale) / 2,
    y,
  });
  layer.add(group);
  return height * scale;
}

function drawCaption(
  text: string,
  y: number,
  fontSize: number,
  fill = "#ffffff",
  bold = false,
) {
  if (!layer || !stage) {
    return 0;
  }
  const caption = new Konva.Text({
    text,
    fontSize,
    fontFamily,
    fontStyle: bold ? "bold" : "normal",
    fill,
    padding: 8,
    align: "center",
    lineHeight: 1.2,
    listening: false,
  });
  caption.width(
    Math.min(
      caption.width(),
      Math.max(1, stage.width() - 32),
    ),
  );
  const group = new Konva.Group({
    x: (stage.width() - caption.width()) / 2,
    y,
    listening: false,
  });
  group.add(
    new Konva.Rect({
      width: caption.width(),
      height: caption.height(),
      fill: "#0000009c",
      listening: false,
    }),
  );
  group.add(caption);
  layer.add(group);
  return caption.height();
}

function rebuildScene() {
  if (!stage || !layer) {
    return;
  }
  layer.destroyChildren();
  renderedNodes = [];
  const lyricY = stage.height() * 0.7;

  if (!inCooldown) {
    const topHeight = drawLine(topLine, lyricY);
    const defaultLineHeight =
      Math.min(55, Math.max(24, stage.width() * 0.045)) *
        1.25 +
      19;
    const lineGap =
      topHeight > 0 ? topHeight + 15 : defaultLineHeight;
    drawLine(bottomLine, lyricY + lineGap);
  } else {
    drawCaption(
      t("player.cooldown"),
      lyricY + 70,
      40,
      "#ffdd00",
      true,
    );
  }

  if (countdown !== null) {
    drawCaption(
      String(countdown),
      lyricY - 75,
      40,
      "#ffffff",
      true,
    );
  }

  if (showTitle && song) {
    let y = Math.max(10, stage.height() * 0.35);

    const details = [
      song.getTitle() || t("player.title.unknown_title"),
      `${t("player.title.artist")}: ${song.getArtist() || t("player.title.unknown_artist")}`,
      `${t("player.title.charter")}: ${song.getCharter() || t("player.title.unknown_charter")}`,
      `${t("player.title.lyricist")}: ${song.getLyricist() || t("player.title.unknown_lyricist")}`,
    ];

    details.forEach((detail, index) => {
      y +=
        drawCaption(
          detail,
          y,
          index === 0 ? 45 : 25,
          "#ffffff",
          index === 0,
        ) + 10;
    });

  }

  accessibleLyrics.value = inCooldown
    ? t("player.cooldown")
    : [topLine, bottomLine]
        .map((line) =>
          line
            .map((node) => (node.pf ?? "") + node.t + (node.sf ?? ""))
            .join(""),
        )
        .filter(Boolean)
        .join("\n");

  updateFill(Number.isFinite(lastTime) ? lastTime : 0);
  layer.batchDraw();
}

function updateFill(time: number) {
  for (const entry of renderedNodes) {
    const { node, text } = entry;
    const progress =
      time >= node.e
        ? 1
        : time <= node.s
          ? 0
          : Math.max(
              0,
              Math.min(
                1,
                (time - node.s) / (node.e - node.s),
              ),
            );
    if (progress === entry.progress) {
      continue;
    }
    entry.progress = progress;
    if (progress === 0 || progress === 1) {
      text.fillPriority("color");
      text.fill(
        progress === 1 ? filledColor : unfilledColor,
      );
    } else {
      text.fillPriority("linear-gradient");
      text.fillLinearGradientColorStops([
        0,
        filledColor,
        progress,
        filledColor,
        progress,
        unfilledColor,
        1,
        unfilledColor,
      ]);
    }
  }
}

function renderTime(time: number) {
  let changed = false;
  if (time < lastTime) {
    resetTimeline();
    changed = true;
  }
  lastTime = time;
  while (
    frameIndex < frames.length &&
    frames[frameIndex]!.time <= time
  ) {
    const frame = frames[frameIndex++]!;
    if (!frame.available) {
      continue;
    }
    changed = true;
    switch (frame.type) {
      case "title_show":
        showTitle = true;
        break;
      case "title_hide":
        showTitle = false;
        break;
      case "countdown":
        countdownTarget =
          frame.time + (frame.countdownFrom ?? 0);
        break;
      case "lyric_top":
        topLine = lyricGroups[frame.lineIndex ?? -1] ?? [];
        break;
      case "lyric_bottom":
        bottomLine =
          lyricGroups[frame.lineIndex ?? -1] ?? [];
        break;
      case "cooldown_start":
        inCooldown = true;
        break;
      case "cooldown_end":
        inCooldown = false;
        break;
    }
  }
  const nextCountdown =
    countdownTarget === null
      ? null
      : (countdownValue(
          countdownTarget - time,
          countdownMode,
        ) ?? null);
  if (nextCountdown !== countdown) {
    countdown = nextCountdown;
    changed = true;
  }
  if (changed) {
    rebuildScene();
  } else {
    updateFill(time);
  }
}

function animate() {
  if (!mounted || !song) {
    return;
  }
  renderTime(
    player.getProcessor()?.getCurrentPlaybackTime() ?? 0,
  );
  animationFrame = requestAnimationFrame(animate);
}

function initializeSong(nextSong: Song) {
  cancelAnimationFrame(animationFrame);
  song = nextSong;
  const data = player.getLyricFrames() as {
    frames?: LyricFrame[];
    lyricGroups?: LyricNodeGroup[];
  };

  frames = [...(data?.frames ?? [])].sort(
    (a, b) => a.time - b.time,
  );

  lyricGroups = data?.lyricGroups ?? [];
  fontFamily =
    (Store.getStore("settings.lyrics.font") as string) ||
    "Arial, sans-serif";
  unfilledColor =
    SettingsManager.instance().getLyricOutlineColor();
  filledColor =
    SettingsManager.instance().getLyricFilledColor();
  countdownMode =
    SettingsManager.instance().getLyricCountdownMode();
  resetTimeline();
  rebuildScene();
  animate();
}

function handleSongPlay(event: { song: Song | null }) {
  if (event.song) {
    initializeSong(event.song);
  }
}

function handleSongStopped() {
  cancelAnimationFrame(animationFrame);
  animationFrame = 0;
  song = null;
  frames = [];
  lyricGroups = [];
  resetTimeline();
  rebuildScene();
}

function resizeCanvas() {
  if (!canvasHost.value || !stage) {
    return;
  }
  const { width, height } =
    canvasHost.value.getBoundingClientRect();
  stage.size({
    width: Math.max(1, width),
    height: Math.max(1, height),
  });
  rebuildScene();
}

watch(locale, rebuildScene);

onMounted(() => {
  if (!canvasHost.value) {
    return;
  }
  mounted = true;
  stage = new Konva.Stage({
    container: canvasHost.value,
    width: 1,
    height: 1,
    listening: false,
  });

  layer = new Konva.Layer({ listening: false });
  stage.add(layer);

  resizeObserver = new ResizeObserver(resizeCanvas);
  resizeObserver.observe(canvasHost.value);
  resizeCanvas();

  globalEvent.on("player_song_played", handleSongPlay);
  globalEvent.on("player_song_stopped", handleSongStopped);

  const current = player.getPlayingSong();
  if (current) {
    initializeSong(current);
  }

  document.fonts.ready.then(() => {
    if (mounted) {
      rebuildScene();
    }
  });

});

onBeforeUnmount(() => {
  mounted = false;
  cancelAnimationFrame(animationFrame);
  resizeObserver?.disconnect();
  globalEvent.off("player_song_played", handleSongPlay);
  globalEvent.off("player_song_stopped", handleSongStopped);
  stage?.destroy();
  stage = undefined;
  layer = undefined;
});
</script>
