import { render, screen } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import HeroAndMorphStageHarness from "../../test/HeroAndMorphStageHarness.svelte";

describe("HeroAndMorphStage component", () => {
  it("switches YouTube tabs, toggles 3D Feeden/FDN mode, links to Kick, and renders clickable Yoda callouts", async () => {
    const user = userEvent.setup();

    render(HeroAndMorphStageHarness, {
      props: {
        locale: "es",
        status: {
          state: "live",
          isLive: true,
          title: "Just Chatting, Reacciones y Retos",
          category: "Just Chatting",
          viewers: 640,
          startedAt: null,
          checkedAt: Date.now(),
        },
      },
    });

    expect(screen.getByText("Prendé el stream, sumate a la FDN.")).toBeTruthy();

    await user.click(screen.getByRole("tab", { name: "Retos" }));
    expect(screen.getByText("CONSEGUI UNA PLAY 5 PARA JUGAR AL GTA 6")).toBeTruthy();
    expect(screen.queryByText("EL CHAT ME PASA TIKTOKS MUY EXTRAÑOS")).toBeNull();

    const fdnModeBtn = screen.getAllByRole("button", { name: "Modo FDN" })[0];
    await user.click(fdnModeBtn);
    expect(fdnModeBtn.getAttribute("aria-pressed")).toBe("true");

    const goToKickLink = screen.getByRole("link", { name: /Ir a Kick/i });
    expect(goToKickLink.getAttribute("href")).toBe("https://kick.com/feeden");

    const calloutLink = screen.getByRole("link", {
      name: /RETO PS5: CONSEGUI UNA PLAY 5 PARA JUGAR AL GTA 6/i,
    });
    expect(calloutLink.getAttribute("href")).toBe("https://www.youtube.com/watch?v=GmKpURtuTog");
  });
});
