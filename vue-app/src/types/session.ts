export interface SessionTenant {
  id: number | null
  tenancyName?: string
  name?: string
  isActive?: boolean
}

export interface SessionUser {
  id: number
  userName: string
  name: string
  surname?: string
  emailAddress?: string
  phoneNumber?: string
  tenantId?: number
  menuOrder?: string
  organizationIds?: string
  roles?: string[]
  permissions?: string[]
}

export interface AuthSession {
  accessToken: string
  user: SessionUser
  tenant?: SessionTenant | null
}

export interface LoginCredentials {
  userNameOrEmailAddress: string
  password: string
  code?: string
}

export interface AuthenticateResult {
  accessToken?: string
  encryptedAccessToken?: string
  expireInSeconds?: number
  shouldResetPassword?: boolean
  userId?: number
  requiresTwoFactorVerification?: boolean
  returnUrl?: string
}

export interface RawSessionInfo {
  user?: Partial<SessionUser> & { userName?: string; name?: string }
  tenant?: SessionTenant | null
  application?: unknown
}
