import { getAwardsSql, getPublicVoteSummary } from "../_lib/db.js";
import { computeIpHmac } from "../_lib/ip.js";
import { getAuthSecrets, readKickSession } from "../_lib/session.js";
import { loadAwardsBallot } from "../_lib/sheets.js";

export async function GET(request: Request): Promise<Response> {
  const [{ config, source }, user] = await Promise.all([
    loadAwardsBallot(),
    readKickSession(request),
  ]);

  const { clientId, clientSecret, sessionSecret, ipSecret } = getAuthSecrets();
  const authConfigured = Boolean(clientId && clientSecret && sessionSecret);

  const sql = getAwardsSql();
  let dbReady = false;
  let totalVoters = 0;
  let categoryVoteCounts: Record<string, number> = {};
  let myVotes: Record<string, string> = {};
  let ipLockedCategories: string[] = [];

  if (sql && ipSecret) {
    try {
      const ipHmac = await computeIpHmac(request, ipSecret);
      const summary = await getPublicVoteSummary(sql, user?.userId ?? null, ipHmac);
      dbReady = true;
      totalVoters = summary.totalVoters;
      categoryVoteCounts = summary.categoryVoteCounts;
      myVotes = summary.myVotes;
      ipLockedCategories = summary.ipLockedCategories;
    } catch {
      dbReady = false;
    }
  }

  return Response.json(
    {
      votingOpen: config.votingOpen,
      titleEs: config.titleEs,
      titleEn: config.titleEn,
      subtitleEs: config.subtitleEs,
      subtitleEn: config.subtitleEn,
      categories: config.categories,
      totalVoters,
      categoryVoteCounts,
      user,
      myVotes,
      ipLockedCategories,
      source,
      authConfigured,
      dbReady,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
}
