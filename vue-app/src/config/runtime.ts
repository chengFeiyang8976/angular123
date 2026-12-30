import { z } from 'zod'

export interface RuntimeFeatures {
  enable3D: boolean
  enableHeartRate: boolean
  enableSeasonSetting: boolean
  enableControlAuthority: boolean
}

export interface RuntimeConfig {
  schemaVersion: number
  title: string
  version: string
  locale: string
  useMock: boolean
  appBaseUrl: string
  remoteServiceBaseUrl: string
  lightServiceBaseUrl: string
  videoServiceBaseUrl: string
  hkCameraUrl: string
  modelServiceBaseUrl: string
  requestTimeoutMs: number
  features: RuntimeFeatures
}

const featuresSchema = z
  .object({
    enable3D: z.boolean().optional(),
    enableHeartRate: z.boolean().optional(),
    enableSeasonSetting: z.boolean().optional(),
    enableControlAuthority: z.boolean().optional(),
  })
  .partial()
  .optional()

const rawConfigSchema = z.object({
  schemaVersion: z.number().int().positive().optional(),
  title: z.string().min(1).optional(),
  appTitle: z.string().min(1).optional(),
  version: z.string().min(1).optional(),
  locale: z.string().min(2).optional(),
  useMock: z.boolean().optional(),
  appBaseUrl: z.string().optional(),
  remoteServiceBaseUrl: z.string().optional(),
  lightServiceBaseUrl: z.string().optional(),
  videoServiceBaseUrl: z.string().optional(),
  hkCameraUrl: z.string().optional(),
  HKCameraUrl: z.string().optional(),
  modelServiceBaseUrl: z.string().optional(),
  requestTimeoutMs: z.number().int().positive().max(120_000).optional(),
  features: featuresSchema,
  // Legacy appconfig.json flags are still accepted during migration.
  Is3DDisplay: z.boolean().optional(),
  IsOpenHeatRate: z.boolean().optional(),
  IsOpenSeasonSetting: z.boolean().optional(),
  IsOpenControlAuthority: z.boolean().optional(),
})

function trimBaseUrl(value: string | undefined): string {
  return (value ?? '').trim().replace(/\/+$/, '')
}

/**
 * Normalizes both the new runtime config shape and the legacy appconfig.json
 * shape into one typed object. Legacy `IsIframe` / `appAutoLoginConifg` are
 * deliberately not accepted: the Vue app does not support auth bypasses.
 */
export function normalizeRuntimeConfig(
  raw: unknown,
  envUseMock = import.meta.env.VITE_USE_MOCK === 'true',
): RuntimeConfig {
  const parsed = rawConfigSchema.parse(raw)
  const flags = parsed.features ?? {}
  return {
    schemaVersion: parsed.schemaVersion ?? 1,
    title: parsed.title ?? parsed.appTitle ?? '人员定位系统',
    version: parsed.version ?? '0.1.0-vue',
    locale: parsed.locale ?? 'zh-CN',
    useMock: parsed.useMock ?? envUseMock,
    appBaseUrl: trimBaseUrl(parsed.appBaseUrl),
    remoteServiceBaseUrl: trimBaseUrl(parsed.remoteServiceBaseUrl),
    lightServiceBaseUrl: trimBaseUrl(parsed.lightServiceBaseUrl),
    videoServiceBaseUrl: trimBaseUrl(parsed.videoServiceBaseUrl),
    hkCameraUrl: trimBaseUrl(parsed.hkCameraUrl ?? parsed.HKCameraUrl),
    modelServiceBaseUrl: trimBaseUrl(parsed.modelServiceBaseUrl),
    requestTimeoutMs: parsed.requestTimeoutMs ?? 20_000,
    features: {
      enable3D: flags.enable3D ?? parsed.Is3DDisplay ?? false,
      enableHeartRate: flags.enableHeartRate ?? parsed.IsOpenHeatRate ?? false,
      enableSeasonSetting: flags.enableSeasonSetting ?? parsed.IsOpenSeasonSetting ?? false,
      enableControlAuthority: flags.enableControlAuthority ?? parsed.IsOpenControlAuthority ?? false,
    },
  }
}

export async function loadRuntimeConfig(): Promise<RuntimeConfig> {
  const url = import.meta.env.VITE_APP_CONFIG_URL || '/appconfig.json'
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  })
  if (!response.ok) {
    throw new Error(`运行时配置加载失败：${url} 返回 HTTP ${response.status}`)
  }
  let body: unknown
  try {
    body = await response.json()
  } catch {
    throw new Error(`运行时配置不是合法 JSON：${url}`)
  }
  return normalizeRuntimeConfig(body)
}

let activeConfig: RuntimeConfig | null = null

export function setRuntimeConfig(config: RuntimeConfig): void {
  activeConfig = config
}

export function getRuntimeConfig(): RuntimeConfig {
  if (!activeConfig) {
    throw new Error('运行时配置尚未加载')
  }
  return activeConfig
}

export function isMockMode(): boolean {
  try {
    return getRuntimeConfig().useMock
  } catch {
    return false
  }
}
