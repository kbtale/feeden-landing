import { timingSafeEqual } from "../_lib/crypto.js";
import { getAdminResults, getAwardsSql } from "../_lib/db.js";
import { getEnv } from "../_lib/env.js";

export async function GET(request: Request): Promise<Response> {
  const adminKey = getEnv("AWARDS_ADMIN_KEY");
  if (!adminKey) {
    return Response.json(
      { error: "not_configured" },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  const url = new URL(request.url);
  const queryKey = url.searchParams.get("key") ?? "";
  const authHeader = request.headers.get("authorization") ?? "";
  const bearerKey = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const supplied = queryKey || bearerKey;

  if (!supplied || !timingSafeEqual(supplied, adminKey)) {
    return Response.json(
      { error: "forbidden" },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const sql = getAwardsSql();
  if (!sql) {
    return Response.json(
      { error: "service_unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const results = await getAdminResults(sql);
  return Response.json(results, {
    status: 200,
    headers: { "Cache-Control": "private, no-store" },
  });
}
