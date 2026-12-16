import { clearSessionCookie } from "../../_lib/session.js";

export async function POST(request: Request): Promise<Response> {
  const headers = new Headers();
  headers.set("Cache-Control", "no-store");
  headers.append("Set-Cookie", clearSessionCookie(request));
  return Response.json({ ok: true }, { status: 200, headers });
}
