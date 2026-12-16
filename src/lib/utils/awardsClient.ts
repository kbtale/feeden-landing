export interface AwardsCandidate {
  id: string;
  categoryId: string;
  name: string;
  subtitleEs: string;
  subtitleEn: string;
  imageUrl: string | null;
  linkUrl: string | null;
}

export interface AwardsCategory {
  id: string;
  titleEs: string;
  titleEn: string;
  descriptionEs: string;
  descriptionEn: string;
  candidates: AwardsCandidate[];
}

export interface KickSessionUser {
  userId: string;
  username: string;
  avatar: string | null;
}

export interface AwardsBallotResponse {
  votingOpen: boolean;
  titleEs: string;
  titleEn: string;
  subtitleEs: string;
  subtitleEn: string;
  categories: AwardsCategory[];
  totalVoters: number;
  categoryVoteCounts: Record<string, number>;
  user: KickSessionUser | null;
  myVotes: Record<string, string>;
  ipLockedCategories: string[];
  source: "sheet" | "fallback";
  authConfigured: boolean;
  dbReady: boolean;
}

export interface AwardsVoteResponse {
  ok?: boolean;
  error?: "auth_required" | "voting_closed" | "invalid_selection" | "already_voted_account" | "already_voted_ip" | "service_unavailable" | "invalid_body";
  categoryId?: string;
  candidateId?: string;
  totalVoters?: number;
  categoryVoteCounts?: Record<string, number>;
  myVotes?: Record<string, string>;
  ipLockedCategories?: string[];
}

export async function fetchAwardsBallot(): Promise<AwardsBallotResponse> {
  const res = await fetch("/api/awards/ballot", {
    method: "GET",
    headers: { Accept: "application/json" },
    credentials: "same-origin",
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as AwardsBallotResponse;
}

export async function submitAwardVote(
  categoryId: string,
  candidateId: string,
): Promise<{ status: number; data: AwardsVoteResponse }> {
  const res = await fetch("/api/awards/vote", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    credentials: "same-origin",
    body: JSON.stringify({ categoryId, candidateId }),
  });
  const data = (await res.json()) as AwardsVoteResponse;
  return { status: res.status, data };
}

export async function logoutKick(): Promise<void> {
  await fetch("/api/auth/kick/logout", {
    method: "POST",
    credentials: "same-origin",
  });
}
