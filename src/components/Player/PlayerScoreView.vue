<template>
  <div
    class="player-score-view"
    :class="`rank-${rank}`"
  >
    <div class="container">
      <div class="score-display">
        <p class="score-title">
          {{ $t("player.score_view.score_result") }}
        </p>
        <p class="score-num">{{ score }}</p>
        <p class="score-rank">
          {{ $t("player.score_view.rank_prefix")
          }}{{ $t(`player.score_view.ranks.${rank}`) }}
        </p>
        <p class="score-complementary">
          {{ complementaryMessage }}
        </p>
      </div>
      <div class="decoration">
        <div class="circle circle-1"></div>
        <div class="circle circle-2"></div>
        <div class="circle circle-3"></div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed } from "vue";
import { useI18n } from "vue-i18n";

export default defineComponent({
  name: "PlayerScoreView",
  props: {
    score: {
      type: Number,
      default: 0,
      validator: (value: number) =>
        value >= 0 && value <= 100,
    },
  },

  setup(props) {
    const { t } = useI18n();

    const rank = computed(() => {
      if (props.score >= 90) {
        return "S";
      }
      if (props.score >= 75) {
        return "A";
      }
      if (props.score >= 50) {
        return "B";
      }
      if (props.score >= 25) {
        return "C";
      }
      return "D";
    });

    const complementaryMessage = computed(() => {
      if (props.score === 100) {
        return t("player.score_view.messages.perfect");
      }
      if (props.score >= 95) {
        return t("player.score_view.messages.incredible");
      }
      if (props.score >= 90) {
        return t("player.score_view.messages.outstanding");
      }
      if (props.score >= 75) {
        return t("player.score_view.messages.excellent");
      }
      if (props.score >= 50) {
        return t("player.score_view.messages.good");
      }
      if (props.score >= 25) {
        return t(
          "player.score_view.messages.keep_practicing",
        );
      }
      if (props.score <= 0) {
        return t("player.score_view.messages.too_shy");
      }
      return t("player.score_view.messages.try_again");
    });

    return {
      rank,
      complementaryMessage,
    };
  },

});
</script>

<style
  scoped
  lang="scss"
  src="./PlayerScoreView.scss"
></style>
