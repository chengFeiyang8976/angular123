<script setup lang="ts">
import { computed, ref } from 'vue'
import HtEngine3D from './components/HtEngine3D.vue'
import type { HtSceneNode } from '@/legacy/engine3d/htEngine3d'
import { flattenEngineScenes, type EngineSceneOption } from '@/legacy/engine3d/sceneOptions'

const engineReady = ref(false)
const engineError = ref('')
const engineScenes = ref<HtSceneNode[]>([])
const engineSceneId = ref<number | string | null>(null)
const engineComponent = ref<InstanceType<typeof HtEngine3D> | null>(null)

const engineSceneOptions = computed<EngineSceneOption[]>(() => flattenEngineScenes(engineScenes.value))

const engineStatusText = computed(() => {
  if (engineError.value) return `三维加载失败：${engineError.value}`
  if (engineReady.value) return `三维场景就绪 · ${engineSceneOptions.value.length || engineScenes.value.length} 个场景`
  return '正在加载 htengine3d 与模型…'
})

function onEngineReady(payload: { scenes: HtSceneNode[] }): void {
  engineReady.value = true
  engineError.value = ''
  engineScenes.value = payload.scenes
  const firstScene = payload.scenes.find((scene) => Number(scene.map) === 0) ?? payload.scenes[0]
  engineSceneId.value = firstScene ? firstScene.map : null
}

function onEngineError(message: string): void {
  engineReady.value = false
  engineError.value = message
}

function onEngineSceneChange(sceneId: number | string): void {
  engineSceneId.value = sceneId
}

function resetEngineView(): void {
  engineComponent.value?.resetView?.()
}
</script>

<template>
  <div class="map-workspace">
    <HtEngine3D
      ref="engineComponent"
      class="map-engine-layer"
      :scene-id="engineSceneId"
      @ready="onEngineReady"
      @error="onEngineError"
      @scene-change="onEngineSceneChange"
    />

    <div class="engine-control" aria-live="polite">
      <span class="engine-control__status" :class="{ 'is-error': engineError, 'is-ready': engineReady }">
        <i aria-hidden="true"></i>
        {{ engineStatusText }}
      </span>
      <select
        v-if="engineReady && engineSceneOptions.length"
        v-model="engineSceneId"
        class="engine-scene-select"
        aria-label="选择三维场景"
      >
        <option v-for="scene in engineSceneOptions" :key="String(scene.id)" :value="scene.id">
          {{ scene.label }}
        </option>
      </select>
      <button
        v-if="engineReady"
        type="button"
        class="ui-button engine-control__button"
        @click="resetEngineView"
      >
        复位视角
      </button>
    </div>
  </div>
</template>

<style scoped>
.map-workspace {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: var(--color-canvas);
}

.map-engine-layer {
  position: absolute;
  inset: 0;
  z-index: 2;
}

.engine-control {
  position: absolute;
  top: 64px;
  left: 50%;
  z-index: 14;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: calc(100% - 32px);
  padding: 6px 8px 6px 12px;
  border: 1px solid rgba(0, 179, 255, 0.3);
  border-radius: var(--radius-pill);
  background: rgba(0, 16, 38, 0.86);
  box-shadow: 0 12px 28px rgba(0, 4, 18, 0.34);
  transform: translateX(-50%);
  backdrop-filter: blur(10px);
}

.engine-control__status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 430px;
  overflow: hidden;
  color: var(--color-text-secondary);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.engine-control__status i {
  width: 6px;
  height: 6px;
  flex: 0 0 6px;
  border-radius: 50%;
  background: var(--color-warning);
  box-shadow: 0 0 9px rgba(255, 165, 0, 0.8);
  animation: engine-status-blink 1.4s ease-in-out infinite;
}

.engine-control__status.is-ready i {
  background: var(--color-success);
  box-shadow: 0 0 9px rgba(103, 194, 58, 0.8);
  animation: none;
}

.engine-control__status.is-error {
  color: #ffb2b2;
}

.engine-control__status.is-error i {
  background: var(--color-danger);
  animation: none;
}

.engine-control__button {
  height: 28px;
  padding: 0 11px;
  font-size: 11px;
}

.engine-scene-select {
  height: 28px;
  max-width: 190px;
  padding: 0 8px;
  border: 1px solid rgba(0, 179, 255, 0.32);
  border-radius: var(--radius-sm);
  outline: none;
  background: #001f30;
  color: #d8f5ff;
  font-size: 11px;
}

.engine-scene-select:focus-visible {
  border-color: var(--color-primary);
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

@keyframes engine-status-blink {
  0%,
  100% {
    opacity: 0.35;
  }
  50% {
    opacity: 1;
  }
}
</style>
