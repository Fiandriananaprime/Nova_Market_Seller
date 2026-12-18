import type { User } from "@/type/auth"
import type { SellerNotificationsResponse } from "@/type/notification"
import { api } from "./axios"

export const getSellerProfile = async (): Promise<User> => {
  const response = await api.get<User>("/seller/profile")
  return response.data
}

export const getSellerNotifications = async (
  page = 1,
  limit = 10,
): Promise<SellerNotificationsResponse> => {
  const response = await api.get<SellerNotificationsResponse>("/account/notifications", {
    params: { page, limit },
  })
  return response.data
}

export const markAllSellerNotificationsRead = async (): Promise<void> => {
  await api.patch("/account/notifications")
}

export const markSellerNotificationRead = async (id: string): Promise<void> => {
  await api.patch(`/account/notifications/${encodeURIComponent(id)}`)
}

// ── Account security (shared account API) ─────────────────────────────────

export type AccountSecurity = {
  twoFactorEnabled: boolean
  emailVerified: boolean
  phoneVerified: boolean
  passwordLastChangedAt: string | null
  lastLoginAt: string | null
}

export type AccountSession = {
  id: string
  device: string
  browser: string
  operatingSystem: string
  ipAddress: string
  location: string | null
  lastActiveAt: string
  createdAt: string
  current: boolean
}

export type TwoFactorSetup = {
  secret: string
  otpauthUrl: string
  qrCodeUrl?: string
}

export type AccountConsents = {
  marketings: boolean
  analytics: boolean
  personnalization: boolean
}

export type DataExportCheck =
  | { status: "ready"; blob: Blob; filename: string }
  | { status: "pending"; state?: string }
  | { status: "none" }
  | { status: "expired" }

export const getAccountSecurity = async (): Promise<AccountSecurity> => {
  const response = await api.get<AccountSecurity>("/account/security")
  return response.data
}

export const getAccountSessions = async (): Promise<AccountSession[]> => {
  const response = await api.get<{ sessions: AccountSession[] }>("/account/sessions")
  return response.data.sessions
}

export const revokeAccountSession = async (sessionId: string): Promise<void> => {
  await api.delete(`/account/sessions/${encodeURIComponent(sessionId)}`)
}

export const revokeOtherAccountSessions = async (): Promise<void> => {
  await api.delete("/account/sessions")
}

export const changeAccountPassword = async (password: string): Promise<void> => {
  await api.patch("/account/profile", { password })
}

export const setupAccountTwoFactor = async (): Promise<TwoFactorSetup> => {
  const response = await api.post<TwoFactorSetup>("/account/2fa/setup")
  return response.data
}

export const verifyAccountTwoFactor = async (code: string): Promise<void> => {
  await api.post("/account/2fa/verify", { code })
}

export const disableAccountTwoFactor = async (): Promise<void> => {
  await api.delete("/account/2fa")
}

export const regenerateAccountRecoveryCodes = async (): Promise<string[]> => {
  const response = await api.post<{ recoveryCodes: string[] }>("/account/2fa/recovery-codes")
  return response.data.recoveryCodes
}

export const sendAccountSudoCode = async (channel: "email" | "phone"): Promise<void> => {
  await api.post(`/auth/sudo/${channel}`)
}

export const verifyAccountSudoCode = async (channel: "email" | "phone", code: string): Promise<void> => {
  await api.post(`/auth/sudo/${channel}/verify`, { code })
}

export const requestAccountDataExport = async (): Promise<{ accepted: boolean; exportId?: string }> => {
  const response = await api.post<{ accepted: boolean; exportId?: string }>("/account/data-export")
  return response.data
}

export const checkAccountDataExport = async (): Promise<DataExportCheck> => {
  const baseURL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "")
  const response = await fetch(`${baseURL}/account/data-export`, {
    method: "GET",
    credentials: "include",
  })
  if (response.status === 404) return { status: "none" }
  if (response.status === 410) return { status: "expired" }
  if (response.status === 202) {
    const payload = (await response.json().catch(() => ({}))) as { status?: string }
    return { status: "pending", state: payload.status }
  }
  if (!response.ok) {
    throw new Error(`Export indisponible (${response.status})`)
  }
  const disposition = response.headers.get("content-disposition") ?? ""
  const match = /filename="?([^";]+)"?/i.exec(disposition)
  return {
    status: "ready",
    blob: await response.blob(),
    filename: match?.[1] ?? "nova-seller-data-export.zip",
  }
}

export const getAccountConsents = async (): Promise<Partial<AccountConsents>> => {
  const response = await api.get<Partial<AccountConsents>>("/account/consents")
  return response.data
}

export const updateAccountConsents = async (body: AccountConsents): Promise<AccountConsents> => {
  const response = await api.patch<AccountConsents>("/account/consents", body)
  return response.data
}
