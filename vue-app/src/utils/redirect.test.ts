import { describe, expect, it } from 'vitest'
import { DEFAULT_AFTER_LOGIN_PATH, safeRedirect } from './redirect'

describe('safeRedirect', () => {
  it('keeps internal paths including query and hash', () => {
    expect(safeRedirect('/app/main/mapview')).toBe('/app/main/mapview')
    expect(safeRedirect('/app/main/loc/locAlarms?tab=history#top')).toBe('/app/main/loc/locAlarms?tab=history#top')
    expect(safeRedirect(['/app/main/loc/locationMarkers'])).toBe('/app/main/loc/locationMarkers')
  })

  it.each([
    'https://evil.example/app',
    '//evil.example/app',
    '/\\evil.example/app',
    'javascript:alert(1)',
    '/account/login',
    '',
    undefined,
    null,
  ])('falls back for unsafe redirect value %s', (value) => {
    expect(safeRedirect(value)).toBe(DEFAULT_AFTER_LOGIN_PATH)
  })
})
