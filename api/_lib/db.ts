import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { getEnv } from "./env.js";

export type AwardsSql = NeonQueryFunction<false, false>;

export interface PublicVoteSummary {
  totalVoters: number;
  categoryVoteCounts: Record<string, number>;
  myVotes: Record<string, string>;
  ipLockedCategories: string[];
}

export type CastVoteResult =
  | { ok: true }
  | { ok: false; reason: "already_voted_account" | "already_voted_ip" };

export interface AdminCategoryResult {
  categoryId: string;
  totalVotes: number;
  candidates: Array<{
    candidateId: string;
    votes: number;
    percentage: number;
  }>;
}

let schemaReadyPromise: Promise<void> | null = null;

export function getAwardsSql(): AwardsSql | null {
  const connectionString = getEnv("DATABASE_URL") ?? getEnv("POSTGRES_URL");
  if (!connectionString) {
    return null;
  }
  return neon(connectionString);
}

export async function ensureAwardsSchema(sql: AwardsSql): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS awards_votes (
          id BIGSERIAL PRIMARY KEY,
          category_id TEXT NOT NULL,
          candidate_id TEXT NOT NULL,
          kick_user_id TEXT NOT NULL,
          kick_username TEXT NOT NULL,
          ip_hmac TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          CONSTRAINT awards_votes_category_user_unique UNIQUE (category_id, kick_user_id),
          CONSTRAINT awards_votes_category_ip_unique UNIQUE (category_id, ip_hmac)
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS awards_votes_category_idx ON awards_votes (category_id)
      `;
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  await schemaReadyPromise;
}

export async function getPublicVoteSummary(
  sql: AwardsSql,
  kickUserId: string | null,
  ipHmac: string,
): Promise<PublicVoteSummary> {
  await ensureAwardsSchema(sql);

  const [voterRows, categoryRows, ipRows, userRows] = await Promise.all([
    sql`SELECT COUNT(DISTINCT kick_user_id)::int AS total_voters FROM awards_votes`,
    sql`SELECT category_id, COUNT(*)::int AS vote_count FROM awards_votes GROUP BY category_id`,
    sql`SELECT category_id FROM awards_votes WHERE ip_hmac = ${ipHmac}`,
    kickUserId
      ? sql`SELECT category_id, candidate_id FROM awards_votes WHERE kick_user_id = ${kickUserId}`
      : Promise.resolve([]),
  ]);

  const totalVoters = Number(voterRows[0]?.total_voters ?? 0);
  const categoryVoteCounts: Record<string, number> = {};
  for (const row of categoryRows) {
    if (typeof row.category_id === "string") {
      categoryVoteCounts[row.category_id] = Number(row.vote_count ?? 0);
    }
  }

  const myVotes: Record<string, string> = {};
  for (const row of userRows) {
    if (typeof row.category_id === "string" && typeof row.candidate_id === "string") {
      myVotes[row.category_id] = row.candidate_id;
    }
  }

  const ipLockedCategories: string[] = [];
  for (const row of ipRows) {
    if (typeof row.category_id === "string") {
      ipLockedCategories.push(row.category_id);
    }
  }

  return {
    totalVoters,
    categoryVoteCounts,
    myVotes,
    ipLockedCategories,
  };
}

export async function castImmutableVote(
  sql: AwardsSql,
  params: {
    categoryId: string;
    candidateId: string;
    kickUserId: string;
    kickUsername: string;
    ipHmac: string;
  },
): Promise<CastVoteResult> {
  await ensureAwardsSchema(sql);

  try {
    await sql`
      INSERT INTO awards_votes (
        category_id,
        candidate_id,
        kick_user_id,
        kick_username,
        ip_hmac
      )
      VALUES (
        ${params.categoryId},
        ${params.candidateId},
        ${params.kickUserId},
        ${params.kickUsername},
        ${params.ipHmac}
      )
    `;
    return { ok: true };
  } catch (err) {
    const pgErr = err as { code?: string; constraint?: string; message?: string };
    if (pgErr?.code === "23505") {
      const constraint = (pgErr.constraint ?? pgErr.message ?? "").toLowerCase();
      if (constraint.includes("ip")) {
        return { ok: false, reason: "already_voted_ip" };
      }
      return { ok: false, reason: "already_voted_account" };
    }
    throw err;
  }
}

export async function getAdminResults(sql: AwardsSql): Promise<{
  totalVoters: number;
  categories: AdminCategoryResult[];
}> {
  await ensureAwardsSchema(sql);

  const [voterRows, candidateRows] = await Promise.all([
    sql`SELECT COUNT(DISTINCT kick_user_id)::int AS total_voters FROM awards_votes`,
    sql`
      SELECT category_id, candidate_id, COUNT(*)::int AS votes
      FROM awards_votes
      GROUP BY category_id, candidate_id
      ORDER BY category_id ASC, votes DESC, candidate_id ASC
    `,
  ]);

  const grouped = new Map<string, Array<{ candidateId: string; votes: number }>>();
  for (const row of candidateRows) {
    if (typeof row.category_id !== "string" || typeof row.candidate_id !== "string") {
      continue;
    }
    const list = grouped.get(row.category_id) ?? [];
    list.push({
      candidateId: row.candidate_id,
      votes: Number(row.votes ?? 0),
    });
    grouped.set(row.category_id, list);
  }

  const categories: AdminCategoryResult[] = [];
  for (const [categoryId, list] of grouped.entries()) {
    const totalVotes = list.reduce((sum, item) => sum + item.votes, 0);
    categories.push({
      categoryId,
      totalVotes,
      candidates: list.map((item) => ({
        candidateId: item.candidateId,
        votes: item.votes,
        percentage: totalVotes > 0 ? Math.round((item.votes / totalVotes) * 1000) / 10 : 0,
      })),
    });
  }

  return {
    totalVoters: Number(voterRows[0]?.total_voters ?? 0),
    categories,
  };
}
