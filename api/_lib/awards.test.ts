import { describe, expect, it } from "vitest";
import { signPayload, verifySignedPayload } from "./crypto";
import { normalizeIp } from "./ip";
import { buildBallotFromCsvTabs, parseCsv } from "./sheets";

describe("awards backend utilities", () => {
  it("normalizes IPv4, IPv4-mapped IPv6, and collapses IPv6 addresses to their /64 prefix", () => {
    expect(normalizeIp("203.0.113.45")).toBe("203.0.113.45");
    expect(normalizeIp("203.0.113.45:54321")).toBe("203.0.113.45");
    expect(normalizeIp("::ffff:198.51.100.7")).toBe("198.51.100.7");

    const hostA = normalizeIp("2800:810:486:8123:1a2b:3c4d:5e6f:0001");
    const hostB = normalizeIp("2800:810:486:8123:ffff:eeee:dddd:cccc");
    expect(hostA).toBe("2800:0810:0486:8123::/64");
    expect(hostB).toBe("2800:0810:0486:8123::/64");
    expect(hostA).toBe(hostB);
  });

  it("signs, verifies, and rejects tampered or expired HMAC payloads", async () => {
    const now = 1_750_000_000_000;
    const secret = "test-signing-secret-32-chars-minimum";
    const token = await signPayload({ userId: "123", username: "fdnfan" }, secret, 600, now);

    const valid = await verifySignedPayload<{ userId: string; username: string }>(
      token,
      secret,
      now + 10_000,
    );
    expect(valid).toEqual({ userId: "123", username: "fdnfan" });

    const tampered = `${token.slice(0, -1)}${token.endsWith("A") ? "B" : "A"}`;
    expect(await verifySignedPayload(tampered, secret, now + 10_000)).toBeNull();
    expect(await verifySignedPayload(token, "wrong-secret", now + 10_000)).toBeNull();
    expect(await verifySignedPayload(token, secret, now + 601_000)).toBeNull();
  });

  it("parses RFC-4180 CSV with quoted commas and escaped quotes", () => {
    const csv = `\uFEFFid,name,notes\r\n"c1","Clip ""Uno""","Risas, chat y caos"\r\nc2,Reto 2,Simple`;
    const rows = parseCsv(csv);
    expect(rows).toEqual([
      ["id", "name", "notes"],
      ["c1", 'Clip "Uno"', "Risas, chat y caos"],
      ["c2", "Reto 2", "Simple"],
    ]);
  });

  it("builds ballot config from CSV tabs, drops inactive or malformed rows, and sanitizes URLs", () => {
    const categoriesCsv = [
      "id,title_es,title_en,description_es,description_en,active",
      "cat-open,Mejor Clip,Best Clip,Desc ES,Desc EN,TRUE",
      "cat-hidden,Oculta,Hidden,No,No,FALSE",
      ",Sin ID,,Desc,Desc,TRUE",
    ].join("\n");

    const candidatesCsv = [
      "id,category_id,name,subtitle_es,subtitle_en,image_url,link_url",
      "cand-1,cat-open,Clip Epico,Sub ES,Sub EN,https://example.com/a.jpg,https://kick.com/feeden",
      "cand-bad-url,cat-open,Bad Link,Sub,Sub,javascript:alert(1),ftp://invalid.test",
      "cand-incomplete,cat-open,,,,,",
      "cand-hidden,cat-hidden,No mostrar,Sub,Sub,,",
    ].join("\n");

    const settingsCsv = [
      "key,value",
      "voting_open,TRUE",
      "title_es,Premios FDN 2026",
      "title_en,FDN Awards 2026",
      "subtitle_es,Subtitulo ES",
      "subtitle_en,Subtitle EN",
    ].join("\n");

    const ballot = buildBallotFromCsvTabs(categoriesCsv, candidatesCsv, settingsCsv);
    expect(ballot.votingOpen).toBe(true);
    expect(ballot.titleEs).toBe("Premios FDN 2026");
    expect(ballot.categories).toHaveLength(1);
    expect(ballot.categories[0].candidates).toHaveLength(2);
    expect(ballot.categories[0].candidates[0].imageUrl).toBe("https://example.com/a.jpg");
    expect(ballot.categories[0].candidates[0].linkUrl).toBe("https://kick.com/feeden");
    expect(ballot.categories[0].candidates[1].imageUrl).toBeNull();
    expect(ballot.categories[0].candidates[1].linkUrl).toBeNull();
  });
});
