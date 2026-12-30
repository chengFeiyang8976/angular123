import { getAccessToken } from '@/auth/token'
import { getRuntimeConfig } from '@/config/runtime'

type QueryValue = string | number | boolean | null | undefined

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
  body?: unknown
  query?: Record<string, QueryValue>
  base?: 'remote' | 'light' | 'video'
  signal?: AbortSignal
  timeoutMs?: number
  skipAuth?: boolean
}

export class ApiError extends Error {
  readonly status: number
  readonly details?: unknown

  constructor(message: string, status: number, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

function readCookie(name: string): string {
  try {
    const prefix = `${encodeURIComponent(name)}=`
    for (const item of document.cookie.split(';')) {
      const piece = item.trim()
      if (piece.startsWith(prefix)) return decodeURIComponent(piece.slice(prefix.length))
    }
  } catch {
    // Ignore cookie access failures.
  }
  return ''
}

function resolveBaseUrl(base: RequestOptions['base']): string {
  const config = getRuntimeConfig()
  if (base === 'light') return config.lightServiceBaseUrl || config.remoteServiceBaseUrl
  if (base === 'video') return config.videoServiceBaseUrl
  return config.remoteServiceBaseUrl
}

export function buildApiUrl(path: string, query?: Record<string, QueryValue>, base: RequestOptions['base'] = 'remote'): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== null && value !== undefined) search.set(key, String(value))
  }
  const suffix = search.size ? `?${search.toString()}` : ''
  return `${resolveBaseUrl(base)}${normalizedPath}${suffix}`
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback
  const record = payload as Record<string, unknown>
  const error = record.error
  if (error && typeof error === 'object') {
    const message = (error as Record<string, unknown>).message
    if (typeof message === 'string' && message.trim()) return message
  }
  for (const key of ['message', 'error_description', 'title']) {
    const value = record[key]
    if (typeof value === 'string' && value.trim()) return value
  }
  return fallback
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const config = getRuntimeConfig()
  const method = options.method ?? 'GET'
  const url = buildApiUrl(path, options.query, options.base)
  const headers = new Headers({ Accept: 'application/json' })

  if (options.body !== undefined && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }
  if (!options.skipAuth) {
    const token = getAccessToken()
    if (token) headers.set('Authorization', `Bearer ${token}`)
  }
  const tenantId = readCookie('Abp.TenantId')
  if (tenantId) headers.set('Abp.TenantId', tenantId)
  if (config.locale) headers.set('.AspNetCore.Culture', `c=${config.locale}|uic=${config.locale}`)

  const controller = new AbortController()
  let timedOut = false
  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, options.timeoutMs ?? config.requestTimeoutMs)
  const onExternalAbort = () => controller.abort()
  if (options.signal) {
    if (options.signal.aborted) controller.abort()
    else options.signal.addEventListener('abort', onExternalAbort, { once: true })
  }

  let response: Response
  try {
    response = await fetch(url, {
      method,
      headers,
      body: options.body === undefined || options.body instanceof FormData
        ? (options.body as FormData | undefined)
        : JSON.stringify(options.body),
      signal: controller.signal,
    })
  } catch (error) {
    if (timedOut) throw new ApiError('请求超时，请稍后重试', 0)
    if ((error as { name?: string }).name === 'AbortError') throw new ApiError('请求已取消', 0)
    throw new ApiError('网络异常，无法连接服务', 0, error)
  } finally {
    clearTimeout(timeoutId)
    options.signal?.removeEventListener('abort', onExternalAbort)
  }

  const text = await response.text()
  let payload: unknown = undefined
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = text
    }
  }

  if (!response.ok) {
    throw new ApiError(
      extractErrorMessage(payload, `请求失败（HTTP ${response.status}）`),
      response.status,
      payload,
    )
  }
  if (!text || response.status === 204) return undefined as T

  if (payload && typeof payload === 'object' && ('result' in payload || 'success' in payload)) {
    const envelope = payload as { result?: T; success?: boolean; error?: unknown }
    if (envelope.success === false || envelope.error) {
      throw new ApiError(extractErrorMessage(payload, '服务返回错误'), response.status, payload)
    }
    return envelope.result as T
  }
  return payload as T
}
