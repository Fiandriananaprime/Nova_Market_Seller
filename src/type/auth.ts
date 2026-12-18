import type { CsrfToken as SharedCsrfToken } from "@Fiandriananaprime/nova_api_type"
import type { UserRole as SharedUserRole, UserStatus as SharedUserStatus } from "@Fiandriananaprime/nova_api_type/auth"

export type UserRole = SharedUserRole
export type UserStatus = SharedUserStatus

export interface User {
  id: string
  firstName: string
  lastName: string
  name?: string
  email: string
  phone: string | null
  role: UserRole
  status: UserStatus
  avatarUrl: string | null
  emailVerified: boolean
  phoneVerified: boolean
  createdAt: string
  updatedAt: string
  lastLoginAt: string | null
  ordersCount: number
}

export interface AuthMe {
  userId: string
  email: string
  phone: string | null
  role: UserRole
  status: UserStatus
  adminRole: string | null
  emailVerified: boolean
  phoneVerified: boolean
}

export type CsrfToken = SharedCsrfToken
