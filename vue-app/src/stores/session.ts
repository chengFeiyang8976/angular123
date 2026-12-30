import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { authApi } from '@/api/auth'
import { clearAccessToken, setAccessToken } from '@/auth/token'
import type { AuthSession, LoginCredentials, SessionTenant, SessionUser } from '@/types/session'

export const useSessionStore = defineStore('session', () => {
  const user = ref<SessionUser | null>(null)
  const tenant = ref<SessionTenant | null>(null)
  const accessToken = ref<string | null>(null)
  const initialized = ref(false)
  const loading = ref(false)

  const isAuthenticated = computed(() => Boolean(user.value && accessToken.value))
  const displayName = computed(() => user.value?.name || user.value?.userName || '未登录')
  const permissionSet = computed(() => new Set(user.value?.permissions ?? []))

  function hasPermission(permission?: string | null): boolean {
    if (!permission) return true
    return permissionSet.value.has(permission)
  }

  function hasAllPermissions(permissions?: readonly string[] | null): boolean {
    if (!permissions || permissions.length === 0) return true
    return permissions.every((permission) => hasPermission(permission))
  }

  function hasAnyPermission(permissions?: readonly string[] | null): boolean {
    if (!permissions || permissions.length === 0) return true
    return permissions.some((permission) => hasPermission(permission))
  }

  function applySession(session: AuthSession): void {
    user.value = session.user
    tenant.value = session.tenant ?? null
    accessToken.value = session.accessToken
    setAccessToken(session.accessToken)
  }

  function clearSession(): void {
    user.value = null
    tenant.value = null
    accessToken.value = null
    clearAccessToken()
  }

  async function login(credentials: LoginCredentials): Promise<void> {
    loading.value = true
    try {
      const session = await authApi.login(credentials)
      applySession(session)
      initialized.value = true
    } finally {
      loading.value = false
    }
  }

  async function restore(): Promise<void> {
    if (initialized.value) return
    loading.value = true
    try {
      const session = await authApi.getCurrentSession()
      applySession(session)
    } catch {
      clearSession()
    } finally {
      initialized.value = true
      loading.value = false
    }
  }

  async function logout(): Promise<void> {
    loading.value = true
    try {
      await authApi.logout()
    } finally {
      clearSession()
      initialized.value = true
      loading.value = false
    }
  }

  return {
    user,
    tenant,
    accessToken,
    initialized,
    loading,
    isAuthenticated,
    displayName,
    permissionSet,
    hasPermission,
    hasAllPermissions,
    hasAnyPermission,
    login,
    restore,
    logout,
    clearSession,
  }
})
