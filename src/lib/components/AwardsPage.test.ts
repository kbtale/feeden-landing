import { render, screen } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import AwardsPageHarness from "../../test/AwardsPageHarness.svelte";
import type { AwardsBallotResponse } from "../utils/awardsClient";

function makeBallot(overrides: Partial<AwardsBallotResponse> = {}): AwardsBallotResponse {
  return {
    votingOpen: true,
    titleEs: "Premios FDN",
    titleEn: "FDN Awards",
    subtitleEs: "Votá a tus favoritos del stream.",
    subtitleEn: "Vote for your stream favorites.",
    categories: [
      {
        id: "mejor-clip",
        titleEs: "Mejor Clip del Año",
        titleEn: "Best Clip of the Year",
        descriptionEs: "El momento más picante de Kick.",
        descriptionEn: "Top moment from Kick.",
        candidates: [
          {
            id: "clip-1",
            categoryId: "mejor-clip",
            name: "Clip PS5",
            subtitleEs: "Reto histórico",
            subtitleEn: "Historic challenge",
            imageUrl: null,
            linkUrl: "https://www.youtube.com/watch?v=GmKpURtuTog",
          },
          {
            id: "clip-2",
            categoryId: "mejor-clip",
            name: "TikToks del Chat",
            subtitleEs: "Reacción bizarra",
            subtitleEn: "Bizarre reaction",
            imageUrl: null,
            linkUrl: null,
          },
        ],
      },
      {
        id: "mejor-reto",
        titleEs: "Mejor Reto",
        titleEn: "Best Challenge",
        descriptionEs: "Desafío en vivo.",
        descriptionEn: "Live challenge.",
        candidates: [
          {
            id: "reto-1",
            categoryId: "mejor-reto",
            name: "80 Días GTA VI",
            subtitleEs: "Serie completa",
            subtitleEn: "Full series",
            imageUrl: null,
            linkUrl: null,
          },
        ],
      },
    ],
    totalVoters: 42,
    categoryVoteCounts: { "mejor-clip": 39, "mejor-reto": 35 },
    user: null,
    myVotes: {},
    ipLockedCategories: [],
    source: "sheet",
    authConfigured: true,
    dbReady: true,
    ...overrides,
  };
}

describe("AwardsPage component", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows Kick sign-in and total voter counts without revealing candidate percentages", () => {
    render(AwardsPageHarness, {
      props: {
        locale: "es",
        initialBallot: makeBallot(),
      },
    });

    expect(screen.getByText("42")).toBeTruthy();
    expect(screen.getByText("personas ya votaron")).toBeTruthy();
    expect(screen.getByText("39 votos en esta terna")).toBeTruthy();
    expect(document.body.textContent).not.toContain("%");

    const loginLinks = screen.getAllByRole("link", { name: /Iniciar sesión con Kick/i });
    expect(loginLinks.length).toBeGreaterThan(0);
    expect(loginLinks[0].getAttribute("href")).toBe("/api/auth/kick/login");
  });

  it("requires 2-step confirmation to submit an immutable vote and locks IP-blocked categories", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: true,
          categoryId: "mejor-clip",
          candidateId: "clip-1",
          totalVoters: 43,
          categoryVoteCounts: { "mejor-clip": 40, "mejor-reto": 35 },
          myVotes: { "mejor-clip": "clip-1" },
          ipLockedCategories: ["mejor-clip", "mejor-reto"],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    render(AwardsPageHarness, {
      props: {
        locale: "es",
        initialBallot: makeBallot({
          user: { userId: "999", username: "fdn_viewer", avatar: null },
          ipLockedCategories: ["mejor-reto"],
        }),
      },
    });

    expect(screen.getByText("fdn_viewer")).toBeTruthy();
    expect(screen.getByText(/Bloqueada en esta conexión/i)).toBeTruthy();

    const selectButtons = screen.getAllByRole("button", { name: "Elegir" });
    expect(selectButtons).toHaveLength(2);
    await user.click(selectButtons[0]);

    const confirmBtn = screen.getByRole("button", { name: /Confirmar voto definitivo/i });
    await user.click(confirmBtn);

    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/awards/vote",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ categoryId: "mejor-clip", candidateId: "clip-1" }),
      }),
    );

    expect(await screen.findByText("Tu voto")).toBeTruthy();
    expect(screen.getByText("43")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Elegir" })).toBeNull();
  });
});
