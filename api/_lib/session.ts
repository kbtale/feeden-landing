import {
  buildCookie,
  isHttpsRequest,
  parseCookies,
  signPayload,
  verifySignedPayload,
} from "./crypto.js";
import { getEnv } from "./env.js";

export const SESSION_COOKIE_NAME = "fdn_kick_session";
export const PKCE_COOKIE_NAME = "fdn_kick_pkce";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;
export const PKCE_TTL_SECONDS = 60 * 10;

export interface KickSessionUser {
  userId: string;
  username: string;
  avatar: string | null;
}

export interface KickPkceState {
  state: string;
  codeVerifier: string;
}

export function getAuthSecrets(): {
  clientId: string | undefined;
  clientSecret: string | undefined;
  sessionSecret: string | undefined;
  ipSecret: string | undefined;
} {
  return {
    clientId: getEnv("KICK_CLIENT_ID"),
    clientSecret: getEnv("KICK_CLIENT_SECRET"),
    sessionSecret: getEnv("SESSION_SECRET"),
    ipSecret: getEnv("IP_HASH_SECRET") ?? getEnv("SESSION_SECRET"),
  };
}

export function getKickRedirectUri(request: Request): string {
  const explicit = getEnv("KICK_REDIRECT_URI");
  if (explicit) {
    return explicit;
  }
  const url = new URL(request.url);
  return `${url.origin}/api/auth/kick/callback`;
}

export async function readKickSession(request: Request): Promise<KickSessionUser | null> {
  const { sessionSecret } = getAuthSecrets();
  if (!sessionSecret) {
    return null;
  }
  const cookies = parseCookies(request.headers.get("cookie"));
  const data = await verifySignedPayload<KickSessionUser>(
    cookies[SESSION_COOKIE_NAME],
    sessionSecret,
  );
  if (!data || !data.userId || !data.username) {
    return null;
  }
  return {
    userId: String(data.userId),
    username: String(data.username),
    avatar: typeof data.avatar === "string" && data.avatar.length > 0 ? data.avatar : null,
  };
}

export async function createSessionCookie(
  user: KickSessionUser,
  secret: string,
  request: Request,
): Promise<string> {
  const token = await signPayload(user, secret, SESSION_TTL_SECONDS);
  return buildCookie(SESSION_COOKIE_NAME, token, {
    maxAge: SESSION_TTL_SECONDS,
    httpOnly: true,
    secure: isHttpsRequest(request),
    sameSite: "Lax",
  });
}

export function clearSessionCookie(request: Request): string {
  return buildCookie(SESSION_COOKIE_NAME, "", {
    maxAge: 0,
    httpOnly: true,
    secure: isHttpsRequest(request),
    sameSite: "Lax",
  });
}

export async function createPkceCookie(
  pkce: KickPkceState,
  secret: string,
  request: Request,
): Promise<string> {
  const token = await signPayload(pkce, secret, PKCE_TTL_SECONDS);
  return buildCookie(PKCE_COOKIE_NAME, token, {
    maxAge: PKCE_TTL_SECONDS,
    httpOnly: true,
    secure: isHttpsRequest(request),
    sameSite: "Lax",
  });
}

export async function readPkceCookie(
  request: Request,
  secret: string,
): Promise<KickPkceState | null> {
  const cookies = parseCookies(request.headers.get("cookie"));
  const data = await verifySignedPayload<KickPkceState>(cookies[PKCE_COOKIE_NAME], secret);
  if (!data || !data.state || !data.codeVerifier) {
    return null;
  }
  return data;
}

export function clearPkceCookie(request: Request): string {
  return buildCookie(PKCE_COOKIE_NAME, "", {
    maxAge: 0,
    httpOnly: true,
    secure: isHttpsRequest(request),
    sameSite: "Lax",
  });
}
