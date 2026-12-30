import type { AuthSession, LoginCredentials, SessionUser } from '@/types/session'

const MOCK_SESSION_KEY = 'indoor-lbs.mock-session'

const DEMO_PERMISSIONS = [
  'Pages.Tenant.Dashboard',
  'Pages.LMaps',
  'Pages.LocationMarkers',
  'Pages.StatisticInfos',
  'Pages.LocAlarms',
  'Pages.LocInspects',
  'Pages.Admin',
  'Pages.Administration.OrganizationUnits',
  'Pages.IpCameras.Create',
  'Pages.IpCameras.Edit',
  'Pages.IpCameras.Delete',
  'Pages.AlarmHistories.Create',
  'Pages.AlarmHistories.Edit',
  'Pages.AlarmHistories.Delete',
]

function createDemoUser(userName: string): SessionUser {
  return {
    id: 1,
    userName,
    name: userName === 'admin' ? '系统管理员' : userName,
    emailAddress: `${userName}@demo.local`,
    tenantId: 1,
    organizationIds: '0',
    menuOrder: '1,2,3,4,6,8,9',
    roles: ['Admin'],
    permissions: [...DEMO_PERMISSIONS],
  }
}

export function mockLogin(credentials: LoginCredentials): AuthSession {
  const userName = credentials.userNameOrEmailAddress.trim()
  if (!userName || !credentials.password) {
    throw new Error('请输入用户名和密码')
  }
  if (credentials.password.length < 4) {
    throw new Error('演示模式密码至少 4 位')
  }
  const session: AuthSession = {
    accessToken: 'mock-access-token',
    user: createDemoUser(userName),
    tenant: { id: 1, tenancyName: 'demo', name: '演示租户' },
  }
  sessionStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(session))
  return session
}

export function mockGetCurrentSession(): AuthSession {
  const raw = sessionStorage.getItem(MOCK_SESSION_KEY)
  if (!raw) throw new Error('演示会话不存在')
  const parsed = JSON.parse(raw) as AuthSession
  if (!parsed.user?.userName || !parsed.accessToken) {
    throw new Error('演示会话无效')
  }
  return parsed
}

export function mockLogout(): void {
  sessionStorage.removeItem(MOCK_SESSION_KEY)
}
