<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'

/**
 * The chest opening animation. While there is no video, a placeholder plays for
 * PLACEHOLDER_MS. To use the real one: put the file in apps/web/public/videos/ and set
 * CHEST_VIDEO_URL, e.g. '/videos/chest-opening.mp4'.
 */
const CHEST_VIDEO_URL = null as string | null
const PLACEHOLDER_MS = 1500

const emit = defineEmits<{ (e: 'ended'): void }>()

let timer = 0
let done = false
function end(): void {
  if (done) return
  done = true
  emit('ended')
}

onMounted(() => {
  if (!CHEST_VIDEO_URL) timer = window.setTimeout(end, PLACEHOLDER_MS)
})
onUnmounted(() => window.clearTimeout(timer))
</script>

<template>
  <div class="video">
    <video
      v-if="CHEST_VIDEO_URL"
      :src="CHEST_VIDEO_URL"
      autoplay
      muted
      playsinline
      @ended="end"
      @error="end"
    ></video>
    <div v-else class="placeholder" role="img" aria-label="Animation d’ouverture du coffre">
      <span class="chest" aria-hidden="true">🧰</span>
      <span class="label">Vidéo d’ouverture du coffre (placeholder)</span>
    </div>
    <button type="button" class="skip" @click="end">Passer ⏭</button>
  </div>
</template>

<style scoped>
.video {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: 0.5rem;
  background: #1d1f2b;
}
video {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.placeholder {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  align-items: center;
  justify-content: center;
  height: 100%;
  border: 2px dashed #6b6f85;
  border-radius: 0.5rem;
  color: #cfc8b8;
}
.chest {
  font-size: 3.5rem;
  animation: shake 0.5s ease-in-out infinite;
}
.label {
  font-size: 0.85rem;
}
.skip {
  position: absolute;
  right: 0.5rem;
  bottom: 0.5rem;
  padding: 0.25rem 0.75rem;
  border: none;
  border-radius: 999px;
  background: rgb(255 255 255 / 0.15);
  color: #fbf7ee;
  font: inherit;
  font-size: 0.8rem;
  cursor: pointer;
}
@keyframes shake {
  25% {
    transform: rotate(-8deg);
  }
  75% {
    transform: rotate(8deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .chest {
    animation: none;
  }
}
</style>
