export interface HtSceneNode {
  map: number | string
  name: string
  child?: HtSceneNode[]
  [key: string]: unknown
}

export interface HtEngineInitOptions {
  container: string
  dev?: boolean
  interval?: number
  heatMapColors?: string[]
  zoomMax?: number
  monitor?: number
  externalModels?: Array<{ path: string; scale: number; type: string }>
  personInfos?: unknown[]
}

export interface HtEngineStarterLike {
  preloadModel(): void
  initEngineContainer(
    options: HtEngineInitOptions,
    callback: (result: { data?: HtSceneNode[] }) => void,
    encryption?: unknown,
  ): void
  switchScene(option: { map: number | string }): void
  resetView?(): void
  topView?(): void
  addListener(event: string, callback: (payload: unknown) => void): void
  removeListener?(event: string, callback: (payload: unknown) => void): void
  applyRotate?(options: Record<string, unknown>): void
  stopRotate?(): void
  enableRotate?(): void
  disableRotate?(): void
  offline?(option: unknown, callback?: () => void): void
  clearGroup?(type: string): void
  [key: string]: unknown
}

interface HtEngineStarterClass {
  createStarter(options: {
    basicPath: string
    decoderModel: { model: number; textStream: string }
  }): void
  Instance(): HtEngineStarterLike | undefined
}

export interface HtEngineInitResult {
  starter: HtEngineStarterLike
  scenes: HtSceneNode[]
}

export const DEFAULT_HT_EXTERNAL_MODELS = [
  { path: 'location2.glb', scale: 2, type: 'location2' },
  { path: 'location3.glb', scale: 2, type: 'location3' },
  { path: 'location4.glb', scale: 2, type: 'location4' },
  { path: 'location5.glb', scale: 2, type: 'location5' },
  { path: 'location6.glb', scale: 2, type: 'location6' },
  { path: 'location12.glb', scale: 2, type: 'location12' },
]

let starterPromise: Promise<HtEngineStarterLike> | null = null

export type HtModelGroupKey = 'sw' | 'ots' | 'ot' | 'sn'

export interface HtModelDownloadEvent {
  group: HtModelGroupKey
  /** `false` when the engine reports a failed download for this group. */
  ok: boolean
}

interface HtEnginePubsub {
  subscribe?: (event: string, callback: (payload: unknown) => void) => void
  unsubscribe?: (event: string, callback: (payload: unknown) => void) => void
  off?: (event: string, callback: (payload: unknown) => void) => void
}

const MODEL_DOWNLOAD_EVENTS: ReadonlyArray<[HtModelGroupKey, string]> = [
  ['sw', 'isSwDownload'],
  ['ots', 'isOtsDownload'],
  ['ot', 'isOtDownload'],
  ['sn', 'isSnDownload'],
]

const HT_MODEL_GROUP_KEYS: readonly HtModelGroupKey[] = ['sw', 'ots', 'ot', 'sn']

/**
 * Expected cached GLB counts for the default `resource` pack
 * (resource/model/model_xm/{sw,ot,ots,sn}.zip). Used to recognise a complete
 * warm cache before/without waiting for download events. If a different
 * resource pack is installed, these values may no longer match; the engine's
 * download events still drive progress in that case.
 */
export const HT_MODEL_CACHE_EXPECTED_COUNTS: Readonly<Record<HtModelGroupKey, number>> = {
  sw: 1,
  ots: 1,
  ot: 16,
  sn: 5,
}

export interface HtModelCacheSnapshot {
  available: boolean
  counts: Partial<Record<HtModelGroupKey, number>>
  completedGroups: HtModelGroupKey[]
  complete: boolean
}

function idbRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function openExistingDatabase(name: string): Promise<IDBDatabase | null> {
  return new Promise<IDBDatabase | null>((resolve) => {
    let finished = false
    let timer = 0
    const finish = (database: IDBDatabase | null): void => {
      if (finished) {
        database?.close()
        return
      }
      finished = true
      window.clearTimeout(timer)
      resolve(database)
    }
    timer = window.setTimeout(() => finish(null), 1_500)
    try {
      const request = indexedDB.open(name)
      request.onsuccess = () => finish(request.result)
      request.onerror = () => finish(null)
      request.onblocked = () => finish(null)
    } catch {
      finish(null)
    }
  })
}

/**
 * Reads the engine's dbTool cache (record `{ id, data: [{ key, blob }] }`) and
 * reports which of the four model groups are already complete. This is what
 * makes a cached second load finish immediately instead of waiting for
 * download events that never fire when the ZIPs are served from IndexedDB.
 */
export async function inspectHtModelCache(): Promise<HtModelCacheSnapshot> {
  const counts: Partial<Record<HtModelGroupKey, number>> = {}
  let available = false

  try {
    if (typeof indexedDB === 'undefined' || typeof indexedDB.databases !== 'function') {
      return { available, counts, completedGroups: [], complete: false }
    }
    const databases = await indexedDB.databases()
    for (const info of databases) {
      if (!info.name) continue
      const database = await openExistingDatabase(info.name)
      if (!database) continue
      try {
        for (const storeName of Array.from(database.objectStoreNames)) {
          for (const group of HT_MODEL_GROUP_KEYS) {
            try {
              const store = database.transaction(storeName, 'readonly').objectStore(storeName)
              const value: unknown = await idbRequest(store.get(group))
              const record = value as { id?: unknown; data?: unknown } | null
              if (record && record.id === group && Array.isArray(record.data)) {
                counts[group] = Math.max(counts[group] ?? 0, record.data.length)
                available = true
              }
            } catch {
              // A database may disappear or be upgrading while we probe it; try next store/database.
            }
          }
        }
      } finally {
        database.close()
      }
    }
  } catch {
    // IDB can be unavailable (privacy mode / quota errors); fall back to event driven progress.
  }

  const completedGroups = HT_MODEL_GROUP_KEYS.filter(
    (group) => (counts[group] ?? 0) >= HT_MODEL_CACHE_EXPECTED_COUNTS[group],
  )
  return { available, counts, completedGroups, complete: completedGroups.length === HT_MODEL_GROUP_KEYS.length }
}

/**
 * htengine3d 8.0.21's public `loadProgress` listener is not emitted during the
 * default scene load. Its internal pubsub still publishes four real download
 * milestones; subscribe to those events to drive the loading progress UI.
 * This is intentionally kept in the adapter because it touches engine
 * internals; callers get a small, stable callback shape instead.
 */
export function subscribeHtModelDownloadProgress(
  starter: HtEngineStarterLike,
  listener: (event: HtModelDownloadEvent) => void,
): () => void {
  const engine = starter.htEngine as { pubsub?: HtEnginePubsub } | undefined
  const pubsub = engine?.pubsub
  if (!pubsub?.subscribe) return () => undefined

  const subscriptions: Array<[string, (payload: unknown) => void]> = []
  for (const [group, eventName] of MODEL_DOWNLOAD_EVENTS) {
    const handler = (payload: unknown): void => {
      const result = payload as { isOk?: boolean } | null | undefined
      listener({ group, ok: result?.isOk !== false })
    }
    pubsub.subscribe(eventName, handler)
    subscriptions.push([eventName, handler])
  }

  return () => {
    for (const [eventName, handler] of subscriptions) {
      try {
        if (pubsub.unsubscribe) pubsub.unsubscribe(eventName, handler)
        else pubsub.off?.(eventName, handler)
      } catch {
        // Older private pubsub implementations don't support unsubscribe.
      }
    }
  }
}

/**
 * Loads htengine3d from the vendored package on first use, bootstraps its
 * singleton and returns the starter. The engine is intentionally isolated
 * behind this adapter: only MapEngine/component code should import it.
 */
export async function getHtEngine3DStarter(): Promise<HtEngineStarterLike> {
  if (!starterPromise) {
    starterPromise = import('htengine3d')
      .then((module) => {
        const loaded = module as unknown as {
          Htengine3dStarter?: HtEngineStarterClass
          default?: { Htengine3dStarter?: HtEngineStarterClass }
        }
        const Starter = loaded.Htengine3dStarter ?? loaded.default?.Htengine3dStarter
        if (!Starter) {
          throw new Error('htengine3d 模块未导出 Htengine3dStarter')
        }
        Starter.createStarter({
          basicPath: new URL('/legacy3d/', window.location.origin).href,
          decoderModel: { model: 0, textStream: '' },
        })
        const instance = Starter.Instance()
        if (!instance) {
          throw new Error('htengine3d 初始化失败：无法取得实例')
        }
        instance.preloadModel()
        return instance
      })
      .catch((cause) => {
        starterPromise = null
        throw cause
      })
  }
  return starterPromise
}

export async function initHtEngine3D(
  containerId: string,
  overrides: Partial<HtEngineInitOptions> = {},
): Promise<HtEngineInitResult> {
  const starter = await getHtEngine3DStarter()
  const options: HtEngineInitOptions = {
    container: containerId,
    dev: false,
    interval: 0.2,
    heatMapColors: ['#FFFF00', '#FFA500', '#FF0000'],
    zoomMax: 1000,
    monitor: 1,
    externalModels: DEFAULT_HT_EXTERNAL_MODELS,
    personInfos: [],
    ...overrides,
  }

  return new Promise<HtEngineInitResult>((resolve, reject) => {
    let settled = false
    const timer = window.setTimeout(() => {
      if (settled) return
      settled = true
      reject(new Error('三维引擎初始化超时（60 秒）'))
    }, 60_000)

    const finish = (callback: () => void) => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      callback()
    }

    try {
      starter.initEngineContainer(options, (result) => {
        finish(() => {
          resolve({
            starter,
            scenes: Array.isArray(result?.data) ? result.data : [],
          })
        })
      })
    } catch (cause) {
      finish(() => {
        reject(cause instanceof Error ? cause : new Error('三维引擎初始化异常'))
      })
    }
  })
}
