<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { CheckCircleOutlined, LoadingOutlined, WarningOutlined } from '@ant-design/icons-vue'
import {
  getHtEngine3DStarter,
  initHtEngine3D,
  inspectHtModelCache,
  subscribeHtModelDownloadProgress,
  type HtEngineStarterLike,
  type HtModelDownloadEvent,
  type HtModelGroupKey,
  type HtSceneNode,
} from '@/legacy/engine3d/htEngine3d'

const props = withDefaults(
  defineProps<{
    containerId?: string
    sceneId?: number | string | null
  }>(),
  {
    containerId: 'ht-engine3d-container',
    sceneId: null,
  },
)

const emit = defineEmits<{
  ready: [payload: { scenes: HtSceneNode[] }]
  error: [message: string]
  sceneChange: [sceneId: number | string]
}>()

const status = ref<'loading' | 'ready' | 'error'>('loading')
const errorMessage = ref('')
const sceneCount = ref(0)
const progress = ref(6)
const progressStage = ref('准备三维引擎…')
const completedModelGroups = ref<HtModelGroupKey[]>([])

const MODEL_GROUPS: ReadonlyArray<{ key: HtModelGroupKey; label: string }> = [
  { key: 'sw', label: 'SW' },
  { key: 'ots', label: 'OTS' },
  { key: 'ot', label: 'OT' },
  { key: 'sn', label: 'SN' },
]
const MODEL_GROUP_COUNT = MODEL_GROUPS.length
const SCENE_READY_PROGRESS = 40
const MODEL_GROUP_STEP = 15
const MODEL_LOAD_FALLBACK_MS = 40_000
const READY_HOLD_MS = 350

let starter: HtEngineStarterLike | null = null
let disposed = false
let sceneInitialized = false
let loadedScenes: HtSceneNode[] = []
let unsubscribeProgress: (() => void) | null = null
let fallbackTimer: number | null = null
let finishTimer: number | null = null
let cachePollTimer: number | null = null
let cachePollBusy = false
let cacheReadyAtStart = false

function handleSceneChange(payload: unknown): void {
  const record = payload as { data?: { sceneMap?: number | string }; sceneMap?: number | string } | null
  const sceneMap = record?.data?.sceneMap ?? record?.sceneMap
  if (sceneMap !== undefined) emit('sceneChange', sceneMap)
}

function clearLoadingTimers(): void {
  if (fallbackTimer !== null) {
    window.clearTimeout(fallbackTimer)
    fallbackTimer = null
  }
  if (finishTimer !== null) {
    window.clearTimeout(finishTimer)
    finishTimer = null
  }
  stopCachePolling()
}

function setProgress(value: number, stage: string): void {
  progress.value = Math.min(100, Math.max(progress.value, Math.round(value)))
  progressStage.value = stage
}

function finishLoading(fallback = false): void {
  if (disposed || status.value !== 'loading' || !sceneInitialized) return
  stopCachePolling()
  if (fallbackTimer !== null) {
    window.clearTimeout(fallbackTimer)
    fallbackTimer = null
  }

  if (fallback) {
    console.warn('[htengine3d] 模型下载里程碑未全部返回，进度条按超时兜底完成', completedModelGroups.value)
    progressStage.value = '场景已就绪，部分模型仍在后台加载'
  } else {
    progressStage.value = '三维场景加载完成'
  }
  progress.value = 100

  if (finishTimer !== null) return
  finishTimer = window.setTimeout(() => {
    finishTimer = null
    if (disposed) return
    status.value = 'ready'
    emit('ready', { scenes: loadedScenes })
    if (props.sceneId !== null && props.sceneId !== undefined) {
      try {
        starter?.switchScene({ map: props.sceneId })
      } catch {
        // The parent selects a valid scene from the engine's own scene tree.
      }
    }
  }, READY_HOLD_MS)
}

function mergeCompletedModelGroups(groups: readonly HtModelGroupKey[]): void {
  if (!groups.length) return
  const merged = new Set<HtModelGroupKey>([...completedModelGroups.value, ...groups])
  if (merged.size !== completedModelGroups.value.length) {
    completedModelGroups.value = [...merged]
  }
}

function updateModelGroupProgress(): void {
  if (disposed || status.value !== 'loading' || !sceneInitialized || finishTimer !== null) return
  const done = completedModelGroups.value.length
  if (done >= MODEL_GROUP_COUNT) {
    finishLoading()
    return
  }
  setProgress(
    SCENE_READY_PROGRESS + done * MODEL_GROUP_STEP,
    `场景已初始化，正在加载场景模型包（${done}/${MODEL_GROUP_COUNT}）…`,
  )
}

function stopCachePolling(): void {
  if (cachePollTimer !== null) {
    window.clearInterval(cachePollTimer)
    cachePollTimer = null
  }
  cachePollBusy = false
}

function startCachePolling(): void {
  stopCachePolling()
  if (disposed) return
  cachePollTimer = window.setInterval(() => {
    if (disposed || status.value !== 'loading' || !sceneInitialized || finishTimer !== null || cachePollBusy) return
    cachePollBusy = true
    void inspectHtModelCache()
      .then((snapshot) => {
        if (disposed || status.value !== 'loading' || finishTimer !== null) return
        mergeCompletedModelGroups(snapshot.completedGroups)
        updateModelGroupProgress()
      })
      .finally(() => {
        cachePollBusy = false
      })
  }, 450)
}

function handleModelDownload(event: HtModelDownloadEvent): void {
  if (disposed || status.value !== 'loading') return
  if (!event.ok) {
    console.warn(`[htengine3d] model group "${event.group}" reported a failed download`)
  }
  mergeCompletedModelGroups([event.group])
  updateModelGroupProgress()
}

async function boot(): Promise<void> {
  try {
    // Let the container mount with its final dimensions before the engine reads them.
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    // Probe before init writes anything, so a warm IndexedDB cache can short-circuit
    // the model-download milestones (the engine does not download cached ZIPs again).
    const cacheProbe = inspectHtModelCache()
    const starterInstance = await getHtEngine3DStarter()
    if (disposed) return
    starter = starterInstance
    unsubscribeProgress = subscribeHtModelDownloadProgress(starterInstance, handleModelDownload)
    const cacheSnapshot = await cacheProbe
    if (disposed) return
    mergeCompletedModelGroups(cacheSnapshot.completedGroups)
    cacheReadyAtStart = cacheSnapshot.complete
    if (cacheReadyAtStart) {
      setProgress(16, '检测到本地模型缓存，正在启动三维场景…')
    } else if (cacheSnapshot.completedGroups.length) {
      setProgress(
        16,
        `检测到本地模型缓存（${cacheSnapshot.completedGroups.length}/${MODEL_GROUP_COUNT}），正在启动场景…`,
      )
    } else {
      setProgress(16, '引擎已就绪，正在装载场景配置、贴图与天空盒…')
    }

    const result = await initHtEngine3D(props.containerId)
    if (disposed) return
    starter = result.starter
    sceneInitialized = true
    loadedScenes = result.scenes
    sceneCount.value = result.scenes.length
    if (import.meta.env.DEV) {
      console.info('[htengine3d] scenes', JSON.stringify(result.scenes))
    }
    starter.addListener?.('sceneChange', handleSceneChange)

    if (cacheReadyAtStart || completedModelGroups.value.length >= MODEL_GROUP_COUNT) {
      finishLoading()
    } else {
      updateModelGroupProgress()
      startCachePolling()
      fallbackTimer = window.setTimeout(() => {
        fallbackTimer = null
        finishLoading(true)
      }, MODEL_LOAD_FALLBACK_MS)
    }
  } catch (cause) {
    if (disposed) return
    clearLoadingTimers()
    unsubscribeProgress?.()
    unsubscribeProgress = null
    status.value = 'error'
    errorMessage.value = cause instanceof Error ? cause.message : '三维引擎加载失败'
    emit('error', errorMessage.value)
  }
}

onMounted(() => {
  void boot()
})

watch(
  () => props.sceneId,
  (sceneId, previous) => {
    if (status.value === 'ready' && sceneId !== null && sceneId !== undefined && sceneId !== previous) {
      try {
        starter?.switchScene({ map: sceneId })
      } catch {
        // Scene switching errors are surfaced by the engine's own event/log UI if needed.
      }
    }
  },
)

onBeforeUnmount(() => {
  disposed = true
  clearLoadingTimers()
  unsubscribeProgress?.()
  unsubscribeProgress = null
  try {
    starter?.removeListener?.('sceneChange', handleSceneChange)
    starter?.stopRotate?.()
  } catch {
    // Engine has no destroy API in 8.0.21; stop cleanly where possible.
  }
})

defineExpose({
  resetView(): void {
    starter?.resetView?.()
  },
  switchScene(sceneId: number | string): void {
    starter?.switchScene({ map: sceneId })
  },
})
</script>

<template>
  <div class="ht-engine3d-shell">
    <div :id="containerId" class="ht-engine3d-canvas" aria-label="三维地图引擎画布"></div>
    <div
      v-if="status === 'loading'"
      class="engine3d-state engine3d-progress"
      role="status"
      aria-live="polite"
    >
      <div class="engine3d-progress__top">
        <span class="engine3d-progress__icon" aria-hidden="true">
          <LoadingOutlined spin />
        </span>
        <div class="engine3d-progress__copy">
          <strong>正在加载三维场景</strong>
          <span>{{ progressStage }}</span>
        </div>
        <b class="engine3d-progress__percent">{{ progress }}<small>%</small></b>
      </div>
      <div
        class="engine3d-progress__track"
        role="progressbar"
        aria-label="三维场景加载进度"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-valuenow="progress"
      >
        <span class="engine3d-progress__fill" :style="{ width: `${progress}%` }"></span>
      </div>
      <div class="engine3d-progress__groups" aria-label="模型包加载状态">
        <span
          v-for="group in MODEL_GROUPS"
          :key="group.key"
          class="model-chip"
          :class="{ 'is-done': completedModelGroups.includes(group.key) }"
        >
          <CheckCircleOutlined v-if="completedModelGroups.includes(group.key)" aria-hidden="true" />
          <LoadingOutlined v-else spin aria-hidden="true" />
          {{ group.label }}
        </span>
      </div>
      <p class="engine3d-progress__hint">
        首次加载会下载并解析场景模型，模型会缓存到浏览器 IndexedDB；加载完成后进度条自动消失。
      </p>
    </div>
    <div v-else-if="status === 'error'" class="engine3d-state engine3d-state--error" role="alert">
      <WarningOutlined aria-hidden="true" />
      <strong>三维场景加载失败</strong>
      <span>{{ errorMessage }}</span>
    </div>
    <div v-else class="engine3d-ready-chip" role="status">
      <i aria-hidden="true"></i>
      htengine3d · 场景已加载（{{ sceneCount }}）
    </div>
  </div>
</template>

<style scoped>
.ht-engine3d-shell {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background:
    radial-gradient(circle at 50% 46%, #063049, #000c1f 62%, #000510 100%);
}

.ht-engine3d-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.ht-engine3d-canvas :deep(canvas) {
  display: block;
  width: 100% !important;
  height: 100% !important;
  outline: none;
}

.engine3d-state {
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: 3;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: min(410px, calc(100% - 48px));
  padding: 22px 26px;
  border: 1px solid rgba(0, 179, 255, 0.36);
  border-radius: var(--radius-md);
  background: rgba(0, 13, 34, 0.86);
  box-shadow: 0 22px 54px rgba(0, 4, 18, 0.5), 0 0 28px rgba(0, 179, 255, 0.12);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  text-align: center;
  transform: translate(-50%, -50%);
  backdrop-filter: blur(10px);
}

.engine3d-state :deep(svg) {
  color: var(--color-primary-alt);
  font-size: 25px;
}

.engine3d-state strong {
  color: #effbff;
  font-size: var(--fs-md);
  font-weight: 600;
}

.engine3d-progress {
  align-items: stretch;
  gap: 14px;
  width: min(510px, calc(100% - 48px));
  padding: 22px 24px 18px;
  text-align: left;
}

.engine3d-progress__top {
  display: flex;
  align-items: center;
  gap: 12px;
}

.engine3d-progress__icon {
  display: grid;
  width: 38px;
  height: 38px;
  flex: 0 0 38px;
  place-items: center;
  border: 1px solid rgba(0, 179, 255, 0.42);
  border-radius: 50%;
  background: rgba(0, 179, 255, 0.1);
  box-shadow: inset 0 0 14px rgba(0, 179, 255, 0.14);
}

.engine3d-state .engine3d-progress__icon :deep(svg) {
  color: #8decff;
  font-size: 18px;
}

.engine3d-progress__copy {
  display: grid;
  flex: 1;
  min-width: 0;
  gap: 4px;
}

.engine3d-progress__copy span {
  color: var(--color-text-secondary);
  font-size: 11px;
  line-height: 1.5;
}

.engine3d-progress__percent {
  flex: none;
  color: #a7efff;
  font-family: var(--font-mono);
  font-size: 28px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.03em;
  text-shadow: 0 0 18px rgba(0, 197, 255, 0.32);
}

.engine3d-progress__percent small {
  margin-left: 2px;
  color: var(--color-text-secondary);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0;
}

.engine3d-progress__track {
  position: relative;
  height: 8px;
  overflow: hidden;
  border: 1px solid rgba(0, 179, 255, 0.28);
  border-radius: var(--radius-pill);
  background: rgba(0, 13, 34, 0.8);
  box-shadow: inset 0 1px 4px rgba(0, 0, 0, 0.36);
}

.engine3d-progress__fill {
  display: block;
  height: 100%;
  overflow: hidden;
  border-radius: inherit;
  background: linear-gradient(90deg, #007fc4 0%, #17c9ff 58%, #a7f4ff 100%);
  box-shadow: 0 0 14px rgba(23, 201, 255, 0.52);
  transition: width 320ms cubic-bezier(0.22, 0.61, 0.36, 1);
}

.engine3d-progress__fill::after {
  display: block;
  width: 100%;
  height: 100%;
  background: linear-gradient(110deg, transparent 20%, rgba(255, 255, 255, 0.32) 45%, transparent 70%);
  background-size: 200% 100%;
  content: '';
  animation: progress-shimmer 1.6s linear infinite;
}

.engine3d-progress__groups {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.model-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 25px;
  padding: 0 9px;
  border: 1px solid rgba(11, 74, 102, 0.65);
  border-radius: var(--radius-pill);
  background: rgba(0, 12, 31, 0.48);
  color: var(--color-text-muted);
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.07em;
  transition: border-color var(--transition-fast), background var(--transition-fast), color var(--transition-fast);
}

.engine3d-state .model-chip :deep(svg) {
  color: var(--color-text-muted);
  font-size: 11px;
}

.model-chip.is-done {
  border-color: rgba(103, 194, 58, 0.4);
  background: rgba(103, 194, 58, 0.09);
  color: #c3f3b4;
}

.engine3d-state .model-chip.is-done :deep(svg) {
  color: #9be282;
}

.engine3d-progress__hint {
  margin: 0;
  color: var(--color-text-muted);
  font-size: 10px;
  line-height: 1.55;
}

.engine3d-state--error {
  border-color: rgba(255, 92, 92, 0.4);
  color: #ffc5c5;
}

.engine3d-state--error :deep(svg) {
  color: #ff8d8d;
}

.engine3d-ready-chip {
  position: absolute;
  top: 20px;
  right: 20px;
  z-index: 4;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 11px;
  border: 1px solid rgba(103, 194, 58, 0.36);
  border-radius: var(--radius-pill);
  background: rgba(0, 16, 31, 0.76);
  color: #b4efa0;
  font-size: 11px;
  backdrop-filter: blur(8px);
}

.engine3d-ready-chip i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color-success);
  box-shadow: 0 0 9px rgba(103, 194, 58, 0.9);
}

@keyframes progress-shimmer {
  from {
    background-position: 200% 0;
  }
  to {
    background-position: -200% 0;
  }
}
</style>
