export const DEFAULT_AFTER_LOGIN_PATH = '/app/main/mapview'

export function safeRedirect(value: unknown, fallback = DEFAULT_AFTER_LOGIN_PATH): string {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string') return fallback
  const candidate = raw.trim()
  if (!candidate.startsWith('/') || candidate.startsWith('//') || candidate.includes('\\')) return fallback
  if (candidate === '/account' || candidate.startsWith('/account/')) return fallback
  try {
    const url = new URL(candidate, 'https://app.local')
    if (url.origin !== 'https://app.local') return fallback
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return fallback
  }
}
