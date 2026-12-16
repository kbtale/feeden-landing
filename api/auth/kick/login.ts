import { randomToken, sha256Base64Url } from "../../_lib/crypto.js";
import { createPkceCookie, getAuthSecrets, getKickRedirectUri } from "../../_lib/session.js";

export async function GET(request: Request): Promise<Response> {
  const { clientId, sessionSecret } = getAuthSecrets();
  if (!clientId || !sessionSecret) {
    return Response.json(
      { error: "kick_auth_not_configured" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const state = randomToken(24);
  const codeVerifier = randomToken(48);
  const codeChallenge = await sha256Base64Url(codeVerifier);
  const redirectUri = getKickRedirectUri(request);

  const authorizeUrl = new URL("https://id.kick.com/oauth/authorize");
  authorizeUrl.searchParams.set("response_type", "code");
  authorizeUrl.searchParams.set("client_id", clientId);
  authorizeUrl.searchParams.set("redirect_uri", redirectUri);
  authorizeUrl.searchParams.set("scope", "user:read");
  authorizeUrl.searchParams.set("state", state);
  authorizeUrl.searchParams.set("code_challenge", codeChallenge);
  authorizeUrl.searchParams.set("code_challenge_method", "S256");

  const pkceCookie = await createPkceCookie({ state, codeVerifier }, sessionSecret, request);
  const headers = new Headers();
  headers.set("Location", authorizeUrl.toString());
  headers.set("Cache-Control", "no-store");
  headers.append("Set-Cookie", pkceCookie);

  return new Response(null, { status: 302, headers });
}
