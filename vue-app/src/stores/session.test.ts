import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { normalizeRuntimeConfig, setRuntimeConfig } from '@/config/runtime'
import { useSessionStore } from './session'

function useMockConfig(): void {
  setRuntimeConfig(normalizeRuntimeConfig({ useMock: true, title: '测试系统' }, true))
}

beforeEach(() => {
  sessionStorage.clear()
  useMockConfig()
  setActivePinia(createPinia())
})

describe('session store (mock mode)', () => {
  it('logs in and exposes granted permissions without a superUser name check', async () => {
    const session = useSessionStore()
    await session.login({ userNameOrEmailAddress: 'demo_user', password: 'demo1234' })

    expect(session.isAuthenticated).toBe(true)
    expect(session.user?.userName).toBe('demo_user')
    expect(session.user?.name).toBe('demo_user')
    expect(session.hasPermission('Pages.Tenant.Dashboard')).toBe(true)
    expect(session.hasAllPermissions(['Pages.LMaps', 'Pages.LocationMarkers'])).toBe(true)
    expect(session.hasPermission('Pages.NotGranted')).toBe(false)
  })

  it('restores a persisted mock session into a fresh pinia instance', async () => {
    const first = useSessionStore()
    await first.login({ userNameOrEmailAddress: 'admin', password: 'demo1234' })

    setActivePinia(createPinia())
    const restored = useSessionStore()
    expect(restored.initialized).toBe(false)
    await restored.restore()
    expect(restored.initialized).toBe(true)
    expect(restored.isAuthenticated).toBe(true)
    expect(restored.user?.name).toBe('系统管理员')
  })

  it('clears the session and persisted demo state on logout', async () => {
    const session = useSessionStore()
    await session.login({ userNameOrEmailAddress: 'admin', password: 'demo1234' })
    await session.logout()

    expect(session.isAuthenticated).toBe(false)
    expect(session.user).toBeNull()
    expect(session.accessToken).toBeNull()
    expect(sessionStorage.length).toBe(0)
  })

  it('rejects incomplete credentials', async () => {
    const session = useSessionStore()
    await expect(session.login({ userNameOrEmailAddress: '', password: 'demo1234' })).rejects.toThrow('请输入用户名和密码')
    expect(session.isAuthenticated).toBe(false)
  })
})
