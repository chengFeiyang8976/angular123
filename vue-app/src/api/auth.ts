import { request } from './http'
import { getRuntimeConfig } from '@/config/runtime'
import { getAccessToken, setAccessToken } from '@/auth/token'
import { mockGetCurrentSession, mockLogin, mockLogout } from '@/mocks/auth'
import type { AuthSession, AuthenticateResult, LoginCredentials, RawSessionInfo, SessionUser } from '@/types/session'

interface AbpUserConfiguration {
  auth?: {
    grantedPermissions?: Record<string, boolean> | string[]
  }
}

function extractPermissions(config: AbpUserConfiguration | null): string[] {
  const granted = config?.auth?.grantedPermissions
  if (!granted) return []
  if (Array.isArray(granted)) return [...granted]
  return Object.entries(granted).filter(([, allowed]) => allowed === true).map(([key]) => key)
}

async function fetchCurrentSession(): Promise<AuthSession> {
  if (getRuntimeConfig().useMock) return mockGetCurrentSession()

  const info = await request<RawSessionInfo>('/api/services/app/Session/GetCurrentLoginInformations')
  const permissionConfig = await request<AbpUserConfiguration>('/AbpUserConfiguration/GetAll')
    .catch(() => null)
  const rawUser = info.user ?? {}
  const userName = rawUser.userName ?? ''
  const user: SessionUser = {
    ...rawUser,
    id: rawUser.id ?? 0,
    userName,
    name: rawUser.name ?? userName,
    permissions: extractPermissions(permissionConfig),
  }
  return {
    accessToken: getAccessToken(),
    user,
    tenant: info.tenant ?? null,
  }
}

export const authApi = {
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    if (getRuntimeConfig().useMock) return mockLogin(credentials)

    const result = await request<AuthenticateResult>('/api/TokenAuth/Authenticate', {
      method: 'POST',
      body: credentials,
      skipAuth: true,
    })
    if (!result.accessToken) throw new Error('登录响应缺少 accessToken')
    setAccessToken(result.accessToken)
    return fetchCurrentSession()
  },

  getCurrentSession: fetchCurrentSession,

  async logout(): Promise<void> {
    if (getRuntimeConfig().useMock) {
      mockLogout()
      return
    }
    await request<void>('/api/TokenAuth/LogOut').catch(() => undefined)
  },
}
