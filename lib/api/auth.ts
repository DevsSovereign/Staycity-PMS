import { request, requestRoute } from "./client";
import type { Timestamp } from "./types";

export type StaffRole =
  | "HOST"
  | "PROPERTY_MANAGER"
  | "FRONT_DESK"
  | "HOUSEKEEPING"
  | "MAINTENANCE"
  | "ACCOUNTANT";

export type StaffProperty = {
  propertyId: string;
  propertyReference: string;
  propertyName: string;
  location: string;
  roles: StaffRole[];
  hmsSetupStatus: string;
};

export type SignedInAccount = {
  id: string;
  email: string;
  fullName?: string | null;
  identityType: "STAFF_ACCOUNT" | "HOST_ACCOUNT";
  properties: StaffProperty[];
};

export type Me = SignedInAccount & {
  sessionId?: string;
  scope?: string;
  sessionExpiresAt?: Timestamp;
  keepSignedIn?: boolean;
};

export type StaffSession = {
  id: string;
  current: boolean;
  scope: string;
  userAgent: string | null;
  ipAddress: string | null;
  keepSignedIn: boolean;
  createdAt: Timestamp;
  lastActiveAt: Timestamp;
  expiresAt: Timestamp;
};

type Message = { message: string };

export const authApi = {
  login: (body: { email: string; password: string; keepSignedIn: boolean }) =>
    requestRoute<SignedInAccount>("/api/auth/login", body),

  logout: () => requestRoute<null>("/api/auth/logout"),

  me: () => request<Me>("/api/auth/account"),

  forgotPassword: (email: string) =>
    request<Message>("staff/auth/forgot-password", {
      method: "POST",
      body: { email },
    }),

  verifyCode: (email: string, code: string) =>
    request<{ verified: boolean; expiresAt: Timestamp }>(
      "staff/auth/verify-code",
      { method: "POST", body: { email, code } },
    ),

  resetPassword: (email: string, code: string, newPassword: string) =>
    request<Message>("staff/auth/reset-password", {
      method: "POST",
      body: { email, code, newPassword },
    }),

  changePassword: (currentPassword: string, newPassword: string) =>
    request<Message & { sessionsRevoked: boolean }>(
      "staff/auth/change-password",
      { method: "POST", body: { currentPassword, newPassword } },
    ),

  sessions: () => request<{ sessions: StaffSession[] }>("staff/auth/sessions"),

  revokeSession: (sessionId: string) =>
    request<{
      sessionId: string;
      revoked: boolean;
      wasCurrentSession: boolean;
    }>(`staff/auth/sessions/${encodeURIComponent(sessionId)}`, {
      method: "DELETE",
    }),

  revokeOtherSessions: () =>
    request<{ revoked: number; keptSessionId: string }>(
      "staff/auth/sessions/revoke-others",
      { method: "POST" },
    ),
};

export const authKeys = {
  me: ["me"] as const,
  sessions: ["me", "sessions"] as const,
};
