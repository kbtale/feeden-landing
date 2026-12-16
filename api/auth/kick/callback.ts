import { timingSafeEqual } from "../../_lib/crypto.js";
import {
  clearPkceCookie,
  createSessionCookie,
  getAuthSecrets,
  getKickRedirectUri,
  readPkceCookie,
  type KickSessionUser,
} from "../../_lib/session.js";

function redirectWithAuthError(request: Request, reason: string): Response {
  const target = new URL("/awards", request.url);
  target.searchParams.set("authError", reason);
  const headers = new Headers();
  headers.set("Location", target.toString());
  headers.set("Cache-Control", "no-store");
  headers.append("Set-Cookie", clearPkceCookie(request));
  return new Response(null, { status: 302, headers });
}

function parseKickUser(payload: unknown): KickSessionUser | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }
  const obj = payload as Record<string, unknown>;
  const dataField = obj.data;
  const candidate = Array.isArray(dataField)
    ? (dataField[0] as Record<string, unknown> | undefined)
    : dataField && typeof dataField === "object"
      ? (dataField as Record<string, unknown>)
      : obj;

  if (!candidate || typeof candidate !== "object") {
    return null;
  }

  const rawId = candidate.user_id ?? candidate.id;
  const rawName = candidate.name ?? candidate.username ?? candidate.slug;
  if ((typeof rawId !== "number" && typeof rawId !== "string") || typeof rawName !== "string") {
    return null;
  }
  const userId = String(rawId).trim();
  const username = rawName.trim();
  if (!userId || !username) {
    return null;
  }

  const rawAvatar = candidate.profile_picture ?? candidate.profile_pic ?? candidate.avatar;
  const avatar = typeof rawAvatar === "string" && rawAvatar.startsWith("https://") ? rawAvatar : null;

  return { userId, username, avatar };
}

export async function GET(request: Request): Promise<Response> {
  const { clientId, clientSecret, sessionSecret } = getAuthSecrets();
  if (!clientId || !clientSecret || !sessionSecret) {
    return redirectWithAuthError(request, "config");
  }

  const url = new URL(request.url);
  const oauthError = url.searchParams.get("error");
  if (oauthError) {
    return redirectWithAuthError(request, "cancelled");
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code || !state) {
    return redirectWithAuthError(request, "missing_code");
  }

  const pkce = await readPkceCookie(request, sessionSecret);
  if (!pkce || !timingSafeEqual(state, pkce.state)) {
    return redirectWithAuthError(request, "invalid_state");
  }

  const redirectUri = getKickRedirectUri(request);
  const tokenBody = new URLSearchParams();
  tokenBody.set("grant_type", "authorization_code");
  tokenBody.set("client_id", clientId);
  tokenBody.set("client_secret", clientSecret);
  tokenBody.set("redirect_uri", redirectUri);
  tokenBody.set("code", code);
  tokenBody.set("code_verifier", pkce.codeVerifier);

  try {
    const tokenRes = await fetch("https://id.kick.com/oauth/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: tokenBody.toString(),
    });

    if (!tokenRes.ok) {
      return redirectWithAuthError(request, "token_exchange");
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: unknown };
    const accessToken =
      typeof tokenJson.access_token === "string" ? tokenJson.access_token : null;
    if (!accessToken) {
      return redirectWithAuthError(request, "token_missing");
    }

    const userRes = await fetch("https://api.kick.com/public/v1/users", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
      },
    });

    if (!userRes.ok) {
      return redirectWithAuthError(request, "user_fetch");
    }

    const userJson: unknown = await userRes.json();
    const user = parseKickUser(userJson);
    if (!user) {
      return redirectWithAuthError(request, "user_parse");
    }

    const sessionCookie = await createSessionCookie(user, sessionSecret, request);
    const target = new URL("/awards", request.url);
    const headers = new Headers();
    headers.set("Location", target.toString());
    headers.set("Cache-Control", "no-store");
    headers.append("Set-Cookie", clearPkceCookie(request));
    headers.append("Set-Cookie", sessionCookie);
    return new Response(null, { status: 302, headers });
  } catch {
    return redirectWithAuthError(request, "network");
  }
}
