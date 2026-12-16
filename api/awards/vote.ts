import { castImmutableVote, getAwardsSql, getPublicVoteSummary } from "../_lib/db.js";
import { computeIpHmac } from "../_lib/ip.js";
import { getAuthSecrets, readKickSession } from "../_lib/session.js";
import { loadAwardsBallot } from "../_lib/sheets.js";

export async function POST(request: Request): Promise<Response> {
  const user = await readKickSession(request);
  if (!user) {
    return Response.json(
      { error: "auth_required" },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: { categoryId?: unknown; candidateId?: unknown };
  try {
    body = (await request.json()) as { categoryId?: unknown; candidateId?: unknown };
  } catch {
    return Response.json(
      { error: "invalid_body" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const categoryId = typeof body.categoryId === "string" ? body.categoryId.trim() : "";
  const candidateId = typeof body.candidateId === "string" ? body.candidateId.trim() : "";
  if (!categoryId || !candidateId) {
    return Response.json(
      { error: "invalid_selection" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { config } = await loadAwardsBallot();
  if (!config.votingOpen) {
    return Response.json(
      { error: "voting_closed" },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const category = config.categories.find((c) => c.id === categoryId);
  const candidate = category?.candidates.find((cand) => cand.id === candidateId);
  if (!category || !candidate) {
    return Response.json(
      { error: "invalid_selection" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { ipSecret } = getAuthSecrets();
  const sql = getAwardsSql();
  if (!sql || !ipSecret) {
    return Response.json(
      { error: "service_unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const ipHmac = await computeIpHmac(request, ipSecret);
  const castResult = await castImmutableVote(sql, {
    categoryId,
    candidateId,
    kickUserId: user.userId,
    kickUsername: user.username,
    ipHmac,
  });

  const summary = await getPublicVoteSummary(sql, user.userId, ipHmac);

  if (!castResult.ok) {
    return Response.json(
      {
        error: castResult.reason,
        ...summary,
      },
      { status: 409, headers: { "Cache-Control": "no-store" } },
    );
  }

  return Response.json(
    {
      ok: true,
      categoryId,
      candidateId,
      ...summary,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
