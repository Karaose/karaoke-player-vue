<template>
  <div class="player-score-view" :class="`rank-${rank}`">
    <div class="container">
      <div class="score-display">
        <p class="score-title">{{ $t('player.score_view.score_result') }}</p>
        <p class="score-num">{{ score }}</p>
        <p class="score-rank">{{ $t('player.score_view.rank_prefix') }}{{ $t(`player.score_view.ranks.${rank}`) }}</p>
        <p class="score-complementary">{{ complementaryMessage }}</p>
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
import { defineComponent, computed } from 'vue';
import { useI18n } from 'vue-i18n';

export default defineComponent({
  name: 'PlayerScoreView',
  props: {
    score: {
      type: Number,
      default: 0,
      validator: (value: number) => value >= 0 && value <= 100
    }
  },
  setup(props) {
    const { t } = useI18n();

    const rank = computed(() => {
      if (props.score >= 90) return 'S';
      if (props.score >= 75) return 'A';
      if (props.score >= 50) return 'B';
      if (props.score >= 25) return 'C';
      return 'D';
    });

    const complementaryMessage = computed(() => {
      if (props.score === 100) return t('player.score_view.messages.perfect');
      if (props.score >= 95) return t('player.score_view.messages.incredible');
      if (props.score >= 90) return t('player.score_view.messages.outstanding');
      if (props.score >= 75) return t('player.score_view.messages.excellent');
      if (props.score >= 50) return t('player.score_view.messages.good');
      if (props.score >= 25) return t('player.score_view.messages.keep_practicing');
      if (props.score <= 0) return t('player.score_view.messages.too_shy');
      return t('player.score_view.messages.try_again');
    });

    return {
      rank,
      complementaryMessage
    };
  }
});
</script>

<style lang="scss" scoped>
.player-score-view {
  width: 100%;
  height: 100%;
  position: fixed;
  top: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(5px);
  z-index: 1000;

  .container {
    width: 80%;
    max-width: 500px;
    height: auto;
    min-height: 400px;
    background: linear-gradient(135deg, #1a1a1a 0%, #000000 100%);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border-radius: 20px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
    padding: 2rem;
    position: relative;
    overflow: hidden;
    border: 1px solid rgba(255, 255, 255, 0.1);
  }

  .score-display {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    z-index: 2;
    text-align: center;
  }

  .score-title {
    font-size: 2rem;
    color: #fff;
    margin-bottom: 1rem;
    font-weight: 300;
    letter-spacing: 1px;
    text-transform: uppercase;
  }

  .score-num {
    font-size: 6.5rem;
    color: #fff;
    font-weight: 700;
    margin: 1rem 0;
    background: linear-gradient(to right, #ffffff, #e0e0e0);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);

    .rank-S & {
      background: linear-gradient(to right, #ffd700, #ffcc00);
      -webkit-background-clip: text;
      background-clip: text;
    }

    .rank-A & {
      background: linear-gradient(to right, #ffffff, #e0e0e0);
      -webkit-background-clip: text;
      background-clip: text;
    }
  }

  .score-rank {
    font-size: 1.8rem;
    color: #fff;
    margin-top: 0.5rem;
    font-weight: 600;

    .rank-S & {
      color: #ffd700;
      text-shadow: 0 0 10px rgba(255, 215, 0, 0.5);
    }

    .rank-A & {
      color: #ffffff;
    }

    .rank-B & {
      color: #4dabf7;
    }

    .rank-C & {
      color: #69db7c;
    }

    .rank-D & {
      color: #ff8787;
    }
  }

  .score-complementary {
    font-size: 1.3rem;
    color: rgba(255, 255, 255, 0.8);
    margin-top: 1.5rem;
    font-weight: 300;
    max-width: 80%;
    line-height: 1.5;
  }

  .decoration {
    position: absolute;
    width: 100%;
    height: 100%;
    top: 0;
    left: 0;
    z-index: 1;
    overflow: hidden;
  }

  .circle {
    position: absolute;
    border-radius: 50%;
    filter: blur(30px);
    opacity: 0.15;
  }

  .circle-1 {
    width: 200px;
    height: 200px;
    background: #4dabf7;
    top: -50px;
    right: -50px;
  }

  .circle-2 {
    width: 300px;
    height: 300px;
    background: #f783ac;
    bottom: -100px;
    left: -100px;
  }

  .circle-3 {
    width: 150px;
    height: 150px;
    background: #69db7c;
    top: 50%;
    left: 30%;
  }

  @media (max-width: 768px) {
    .container {
      width: 90%;
      padding: 1.5rem;
    }

    .score-title {
      font-size: 1.5rem;
    }

    .score-num {
      font-size: 4rem;
    }

    .score-rank {
      font-size: 1.5rem;
    }

    .score-complementary {
      font-size: 1.1rem;
    }
  }
}
</style>
