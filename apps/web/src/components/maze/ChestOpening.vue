<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import lidUrl from '@/assets/chest/haut.png'
import bodyUrl from '@/assets/chest/bas.png'

/** The chest shakes, then its lid and body fly apart; `ended` fires when it is over. */
const emit = defineEmits<{ (e: 'ended'): void }>()

/** Slightly longer than the animation: in case `animationend` never comes (hidden tab…). */
const FALLBACK_MS = 1800

let timer = 0
let done = false
function end(): void {
  if (done) return
  done = true
  emit('ended')
}

onMounted(() => {
  timer = window.setTimeout(end, FALLBACK_MS)
})
onUnmounted(() => window.clearTimeout(timer))
</script>

<template>
  <div class="scene" role="img" aria-label="Le coffre s’ouvre">
    <div class="chest" @animationend.self="end">
      <img class="lid" :src="lidUrl" alt="" />
      <img class="body" :src="bodyUrl" alt="" />
    </div>
    <button type="button" class="skip" @click="end">Passer</button>
  </div>
</template>

<style scoped>
.scene {
  --duration: 1.5s;
  /* Chest width (417px on a 640px stage) and the lock overlapping the body, in chest widths */
  --width: 65.16cqw;
  --lock: 0.1727;

  position: relative;
  container-type: size;
  display: grid;
  place-items: center;
  width: 100%;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: radial-gradient(ellipse at 50% 30%, var(--wall-lit), var(--wall-deep) 75%);
}
.chest {
  display: flex;
  flex-direction: column;
  width: var(--width);
  animation: shake var(--duration) linear both;
}
.chest img {
  display: block;
  width: 100%;
  height: auto;
}
.lid {
  position: relative;
  z-index: 2;
  margin-bottom: calc(var(--width) * var(--lock) * -1);
  animation: lift var(--duration) linear both;
}
.body {
  animation: drop var(--duration) linear both;
}
.skip {
  position: absolute;
  right: 0.5rem;
  bottom: 0.5rem;
  padding: 0.2rem 0.7rem;
  border: 1px solid var(--brass-deep);
  border-radius: 2px;
  background: rgb(0 0 0 / 0.35);
  color: var(--on-wall);
  font-size: 0.8rem;
  cursor: pointer;
}
.skip:hover {
  border-color: var(--brass);
}

/* Damped shaking (±12°), then a slight zoom while it opens */
@keyframes shake {
  0.0% {
    transform: rotate(0deg) scale(1);
  }
  2.222% {
    transform: rotate(-1.7deg) scale(1);
  }
  4.444% {
    transform: rotate(-3.3deg) scale(1);
  }
  6.667% {
    transform: rotate(-5deg) scale(1);
  }
  8.889% {
    transform: rotate(-6.6deg) scale(1);
  }
  11.111% {
    transform: rotate(-8.3deg) scale(1);
  }
  13.333% {
    transform: rotate(-10deg) scale(1);
  }
  15.556% {
    transform: rotate(-11.7deg) scale(1);
  }
  17.778% {
    transform: rotate(-9.7deg) scale(1);
  }
  20.0% {
    transform: rotate(-6.9deg) scale(1);
  }
  22.222% {
    transform: rotate(-4deg) scale(1);
  }
  24.444% {
    transform: rotate(-1.1deg) scale(1);
  }
  26.667% {
    transform: rotate(1.7deg) scale(1);
  }
  28.889% {
    transform: rotate(4.6deg) scale(1);
  }
  31.111% {
    transform: rotate(7.4deg) scale(1);
  }
  33.333% {
    transform: rotate(10.3deg) scale(1);
  }
  35.556% {
    transform: rotate(11.6deg) scale(1);
  }
  37.778% {
    transform: rotate(10.6deg) scale(1);
  }
  40.0% {
    transform: rotate(9.6deg) scale(1);
  }
  42.222% {
    transform: rotate(8.6deg) scale(1);
  }
  44.444% {
    transform: rotate(7.6deg) scale(1);
  }
  46.667% {
    transform: rotate(6.6deg) scale(1);
  }
  48.889% {
    transform: rotate(5.6deg) scale(1);
  }
  51.111% {
    transform: rotate(4.6deg) scale(1);
  }
  53.333% {
    transform: rotate(3.6deg) scale(1);
  }
  55.556% {
    transform: rotate(2.6deg) scale(1);
  }
  57.778% {
    transform: rotate(1.6deg) scale(1);
  }
  60.0% {
    transform: rotate(0.6deg) scale(1);
  }
  62.222% {
    transform: rotate(0deg) scale(1.005);
  }
  64.444% {
    transform: rotate(0deg) scale(1.014);
  }
  66.667% {
    transform: rotate(0deg) scale(1.03);
  }
  68.889% {
    transform: rotate(0deg) scale(1.038);
  }
  71.111% {
    transform: rotate(0deg) scale(1.0503);
  }
  73.333% {
    transform: rotate(0deg) scale(1.0626);
  }
  75.556% {
    transform: rotate(0deg) scale(1.0749);
  }
  77.778% {
    transform: rotate(0deg) scale(1.0872);
  }
  80.0% {
    transform: rotate(0deg) scale(1.0995);
  }
  82.222% {
    transform: rotate(0deg) scale(1.1118);
  }
  84.444% {
    transform: rotate(0deg) scale(1.1241);
  }
  86.667% {
    transform: rotate(0deg) scale(1.1364);
  }
  88.889% {
    transform: rotate(0deg) scale(1.1487);
  }
  91.111% {
    transform: rotate(0deg) scale(1.161);
  }
  93.333% {
    transform: rotate(0deg) scale(1.1733);
  }
  95.556% {
    transform: rotate(0deg) scale(1.1856);
  }
}
/* The lid rises out of the stage */
@keyframes lift {
  0%,
  60.0% {
    transform: translateY(0);
  }
  62.222% {
    transform: translateY(-0.933cqw);
  }
  64.444% {
    transform: translateY(-3.236cqw);
  }
  66.667% {
    transform: translateY(-5.158cqw);
  }
  68.889% {
    transform: translateY(-6.623cqw);
  }
  71.111% {
    transform: translateY(-8.628cqw);
  }
  73.333% {
    transform: translateY(-10.646cqw);
  }
  75.556% {
    transform: translateY(-12.617cqw);
  }
  77.778% {
    transform: translateY(-14.544cqw);
  }
  80.0% {
    transform: translateY(-16.428cqw);
  }
  82.222% {
    transform: translateY(-18.27cqw);
  }
  84.444% {
    transform: translateY(-20.072cqw);
  }
  86.667% {
    transform: translateY(-21.834cqw);
  }
  88.889% {
    transform: translateY(-23.559cqw);
  }
  91.111% {
    transform: translateY(-25.248cqw);
  }
  93.333% {
    transform: translateY(-26.901cqw);
  }
  95.556% {
    transform: translateY(-28.519cqw);
  }
}
/* The body drops out of the stage */
@keyframes drop {
  0%,
  60.0% {
    transform: translateY(0);
  }
  62.222% {
    transform: translateY(1.088cqw);
  }
  64.444% {
    transform: translateY(3.698cqw);
  }
  66.667% {
    transform: translateY(5.765cqw);
  }
  68.889% {
    transform: translateY(8.43cqw);
  }
  71.111% {
    transform: translateY(11.024cqw);
  }
  73.333% {
    transform: translateY(13.558cqw);
  }
  75.556% {
    transform: translateY(16.033cqw);
  }
  77.778% {
    transform: translateY(18.453cqw);
  }
  80.0% {
    transform: translateY(20.819cqw);
  }
  82.222% {
    transform: translateY(23.133cqw);
  }
  84.444% {
    transform: translateY(25.395cqw);
  }
  86.667% {
    transform: translateY(27.609cqw);
  }
  88.889% {
    transform: translateY(29.776cqw);
  }
  91.111% {
    transform: translateY(31.896cqw);
  }
  93.333% {
    transform: translateY(33.972cqw);
  }
  95.556% {
    transform: translateY(36.005cqw);
  }
}
</style>
