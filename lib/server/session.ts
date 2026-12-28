import type { NextResponse } from "next/server";

export const ACCESS_COOKIE = "sc_access";
export const REFRESH_COOKIE = "sc_refresh";
export const KEEP_COOKIE = "sc_keep";
export const ACCOUNT_COOKIE = "sc_account";

export type SessionTokens = {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
};

const baseCookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

function sessionExpiry(tokens: SessionTokens, keepSignedIn: boolean) {
  return keepSignedIn
    ? { expires: new Date(tokens.refreshTokenExpiresAt) }
    : {};
}

export function writeSession(
  response: NextResponse,
  tokens: SessionTokens,
  keepSignedIn: boolean,
) {
  const expiry = sessionExpiry(tokens, keepSignedIn);
  response.cookies.set(ACCESS_COOKIE, tokens.accessToken, {
    ...baseCookie,
    expires: new Date(tokens.accessTokenExpiresAt),
  });
  response.cookies.set(REFRESH_COOKIE, tokens.refreshToken, {
    ...baseCookie,
    ...expiry,
  });
  response.cookies.set(KEEP_COOKIE, keepSignedIn ? "1" : "0", {
    ...baseCookie,
    ...expiry,
  });
}

export function writeAccount(
  response: NextResponse,
  account: unknown,
  tokens: SessionTokens,
  keepSignedIn: boolean,
) {
  response.cookies.set(ACCOUNT_COOKIE, JSON.stringify(account), {
    ...baseCookie,
    ...sessionExpiry(tokens, keepSignedIn),
  });
}

export function readAccount(value: string | undefined) {
  if (!value) return null;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

export function clearSession(response: NextResponse) {
  for (const name of [
    ACCESS_COOKIE,
    REFRESH_COOKIE,
    KEEP_COOKIE,
    ACCOUNT_COOKIE,
  ]) {
    response.cookies.set(name, "", { ...baseCookie, maxAge: 0 });
  }
}
