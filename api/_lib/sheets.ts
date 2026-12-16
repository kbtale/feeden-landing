import { getEnv } from "./env.js";

export const DEFAULT_AWARDS_SHEET_ID = "1HtlMdlVs1swLy4wMyYgGizTepml07XNfvIbBIIny2Fg";
const SHEET_CACHE_TTL_MS = 30_000;
const SHEET_FETCH_TIMEOUT_MS = 4500;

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

export interface AwardsBallotConfig {
  votingOpen: boolean;
  titleEs: string;
  titleEn: string;
  subtitleEs: string;
  subtitleEn: string;
  categories: AwardsCategory[];
}

const FALLBACK_CATEGORIES_CSV = [
  "id,title_es,title_en,description_es,description_en,active",
  "mejor-clip,Mejor Clip del Año,Best Clip of the Year,El momento más épico o bizarro que salió del vivo en Kick.,The most iconic or chaotic moment straight from the Kick stream.,TRUE",
  "mejor-reto,Mejor Reto,Best Challenge,El desafío que más bancó el chat de principio a fin.,The challenge chat rallied behind from start to finish.,TRUE",
  "mejor-fanpage,Mejor Fanpage FDN,Best FDN Fanpage,La cuenta de la comunidad que siempre sube los mejores clips y shorts.,The community page always posting the best clips and shorts.,TRUE",
  "mejor-reaccion,Mejor Reacción,Best Reaction,La reacción en vivo que hizo explotar el chat.,The live reaction that broke chat.,TRUE",
].join("\n");

const FALLBACK_CANDIDATES_CSV = [
  "id,category_id,name,subtitle_es,subtitle_en,image_url,link_url",
  "clip-play5-gta6,mejor-clip,Conseguí una PS5 para jugar al GTA 6,Momento histórico del reto rumbo a GTA VI,Historic milestone moment on the GTA VI challenge,,https://www.youtube.com/watch?v=GmKpURtuTog",
  "clip-tiktoks-chat,mejor-clip,El chat pasa TikToks imposibles,El clip con las caras más bizarras del vivo,Unfiltered reactions to chat's strangest TikToks,,https://www.youtube.com/watch?v=JAk4QBJEENw",
  "clip-nada-sentido,mejor-clip,Nada tenía sentido hasta el final,Giro inesperado en pleno stream de gaming,Unexpected plot twist during live gaming,,https://www.youtube.com/watch?v=zIUBj6gO5kM",
  "reto-80-dias,mejor-reto,80 Días PS5 y GTA VI,La serie completa arrancando desde cero,The full 80-day challenge starting from scratch,,https://www.youtube.com/watch?v=Fck-cG1A68g",
  "reto-primer-trabajo,mejor-reto,Mi Primer Trabajo en el Reto,Saliendo a laburar para juntar para la Play,Hustling on the first job of the PS5 challenge,,https://www.youtube.com/watch?v=kVeqRK5880Q",
  "reto-tierra-60s,mejor-reto,Destruye la Tierra en 60 segundos,Contrarreloj absurdo jugando con la presión del chat,Chaotic 60-second challenge under chat pressure,,https://www.youtube.com/watch?v=wkz3ympvAMg",
  "fan-fdn-clips,mejor-fanpage,FDN Clips (@fdn_clips),Clips diarios y momentos picantes en Instagram,Daily clips and top stream moments on Instagram,,https://www.instagram.com/fdn_clips",
  "fan-fedenismo-67,mejor-fanpage,Fedenismo 67 (@fedenismo_67),Edits\, memes internos y archivo del universo FDN,Edits\, inside jokes\, and FDN community archive,,https://www.instagram.com/fedenismo_67",
  "fan-feedenman,mejor-fanpage,Feedenman (@feedenman),Reels y TikToks con lo mejor de cada vivo,Reels and TikTok edits from every stream,,https://www.tiktok.com/@fedenman",
  "reaccion-code-veronica,mejor-reaccion,Tráiler Resident Evil Code Veronica,Reacción en vivo con todo el chat al anuncio,Live stream reaction to the Code Veronica trailer,,https://www.youtube.com/watch?v=FijWqsAf3p8",
  "reaccion-tiktoks-extranos,mejor-reaccion,TikToks Muy Extraños del Chat,Maratón de videos bizarros mandados por la FDN,Marathon of bizarre viewer-submitted TikToks,,https://www.youtube.com/watch?v=JAk4QBJEENw",
  "reaccion-kick-vivo,mejor-reaccion,Reacción en directo en Kick,Ida y vuelta sin filtro en Just Chatting,Unfiltered Just Chatting live reactions on Kick,,https://kick.com/feeden",
]
  .map((line) => line.replace("Edits\\, memes internos y archivo del universo FDN", "\"Edits, memes internos y archivo del universo FDN\"").replace("Edits\\, inside jokes\\, and FDN community archive", "\"Edits, inside jokes, and FDN community archive\""))
  .join("\n");

const FALLBACK_SETTINGS_CSV = [
  "key,value",
  "voting_open,TRUE",
  "title_es,Premios FDN",
  "title_en,FDN Awards",
  "subtitle_es,Votá a tus favoritos del stream. Un voto definitivo por categoría.",
  "subtitle_en,Vote for your stream favorites. One final vote per category.",
].join("\n");

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let field = "";
  let inQuotes = false;

  const clean = text.replace(/^\uFEFF/, "");

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      currentRow.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      currentRow.push(field.trim());
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }

  currentRow.push(field.trim());
  if (currentRow.some((cell) => cell.length > 0)) {
    rows.push(currentRow);
  }

  return rows;
}

function indexMap(headerRow: string[]): Map<string, number> {
  const map = new Map<string, number>();
  headerRow.forEach((col, index) => {
    map.set(col.trim().toLowerCase(), index);
  });
  return map;
}

function cellAt(row: string[], map: Map<string, number>, key: string): string {
  const idx = map.get(key);
  if (idx === undefined) {
    return "";
  }
  return (row[idx] ?? "").trim();
}

function isTruthyCell(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  return normalized === "" || normalized === "true" || normalized === "1" || normalized === "yes" || normalized === "si" || normalized === "sí";
}

function sanitizeOptionalUrl(value: string): string | null {
  if (!value) {
    return null;
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function buildBallotFromCsvTabs(
  categoriesCsv: string,
  candidatesCsv: string,
  settingsCsv: string,
): AwardsBallotConfig {
  const settingsRows = parseCsv(settingsCsv);
  const settingsMap = new Map<string, string>();
  if (settingsRows.length >= 2) {
    const sIdx = indexMap(settingsRows[0]);
    const keyCol = sIdx.get("key") ?? 0;
    const valCol = sIdx.get("value") ?? 1;
    for (let i = 1; i < settingsRows.length; i++) {
      const k = (settingsRows[i][keyCol] ?? "").trim().toLowerCase();
      const v = (settingsRows[i][valCol] ?? "").trim();
      if (k) {
        settingsMap.set(k, v);
      }
    }
  }

  const votingOpen = (settingsMap.get("voting_open") ?? "TRUE").toLowerCase() !== "false";
  const titleEs = settingsMap.get("title_es") || "Premios FDN";
  const titleEn = settingsMap.get("title_en") || "FDN Awards";
  const subtitleEs =
    settingsMap.get("subtitle_es") ||
    "Votá a tus favoritos del stream. Un voto definitivo por categoría.";
  const subtitleEn =
    settingsMap.get("subtitle_en") ||
    "Vote for your stream favorites. One final vote per category.";

  const categoryRows = parseCsv(categoriesCsv);
  const categoriesById = new Map<string, AwardsCategory>();
  const categories: AwardsCategory[] = [];

  if (categoryRows.length >= 2) {
    const cIdx = indexMap(categoryRows[0]);
    for (let i = 1; i < categoryRows.length; i++) {
      const row = categoryRows[i];
      const id = cellAt(row, cIdx, "id");
      const titleEsCell = cellAt(row, cIdx, "title_es");
      const titleEnCell = cellAt(row, cIdx, "title_en") || titleEsCell;
      const activeCell = cellAt(row, cIdx, "active");
      if (!id || !titleEsCell || !isTruthyCell(activeCell) || categoriesById.has(id)) {
        continue;
      }
      const category: AwardsCategory = {
        id,
        titleEs: titleEsCell,
        titleEn: titleEnCell,
        descriptionEs: cellAt(row, cIdx, "description_es"),
        descriptionEn: cellAt(row, cIdx, "description_en") || cellAt(row, cIdx, "description_es"),
        candidates: [],
      };
      categoriesById.set(id, category);
      categories.push(category);
    }
  }

  const candidateRows = parseCsv(candidatesCsv);
  const seenCandidateKeys = new Set<string>();
  if (candidateRows.length >= 2) {
    const nIdx = indexMap(candidateRows[0]);
    for (let i = 1; i < candidateRows.length; i++) {
      const row = candidateRows[i];
      const id = cellAt(row, nIdx, "id");
      const categoryId = cellAt(row, nIdx, "category_id");
      const name = cellAt(row, nIdx, "name");
      if (!id || !categoryId || !name) {
        continue;
      }
      const targetCategory = categoriesById.get(categoryId);
      const dedupeKey = `${categoryId}::${id}`;
      if (!targetCategory || seenCandidateKeys.has(dedupeKey)) {
        continue;
      }
      seenCandidateKeys.add(dedupeKey);
      const subtitleEsCell = cellAt(row, nIdx, "subtitle_es");
      const subtitleEnCell = cellAt(row, nIdx, "subtitle_en") || subtitleEsCell;
      targetCategory.candidates.push({
        id,
        categoryId,
        name,
        subtitleEs: subtitleEsCell,
        subtitleEn: subtitleEnCell,
        imageUrl: sanitizeOptionalUrl(cellAt(row, nIdx, "image_url")),
        linkUrl: sanitizeOptionalUrl(cellAt(row, nIdx, "link_url")),
      });
    }
  }

  return {
    votingOpen,
    titleEs,
    titleEn,
    subtitleEs,
    subtitleEn,
    categories: categories.filter((c) => c.candidates.length > 0),
  };
}

let cachedResult: {
  config: AwardsBallotConfig;
  source: "sheet" | "fallback";
  expiresAt: number;
} | null = null;

async function fetchSheetTabCsv(sheetId: string, tabName: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SHEET_FETCH_TIMEOUT_MS);
  try {
    const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheetId)}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(tabName)}`;
    const res = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "text/csv,text/plain,*/*",
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Sheet tab ${tabName} HTTP ${res.status}`);
    }
    const contentType = (res.headers.get("content-type") ?? "").toLowerCase();
    const text = await res.text();
    if (contentType.includes("text/html") || text.trimStart().startsWith("<!")) {
      throw new Error(`Sheet tab ${tabName} returned HTML`);
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}

export async function loadAwardsBallot(): Promise<{
  config: AwardsBallotConfig;
  source: "sheet" | "fallback";
}> {
  const now = Date.now();
  if (cachedResult && cachedResult.expiresAt > now) {
    return {
      config: cachedResult.config,
      source: cachedResult.source,
    };
  }

  const sheetId = getEnv("AWARDS_SHEET_ID") ?? DEFAULT_AWARDS_SHEET_ID;
  try {
    const [categoriesCsv, candidatesCsv, settingsCsv] = await Promise.all([
      fetchSheetTabCsv(sheetId, "Categories"),
      fetchSheetTabCsv(sheetId, "Candidates"),
      fetchSheetTabCsv(sheetId, "Settings"),
    ]);
    const config = buildBallotFromCsvTabs(categoriesCsv, candidatesCsv, settingsCsv);
    if (config.categories.length === 0) {
      throw new Error("Empty ballot from Google Sheet");
    }
    cachedResult = {
      config,
      source: "sheet",
      expiresAt: now + SHEET_CACHE_TTL_MS,
    };
    return { config, source: "sheet" };
  } catch {
    const fallback = buildBallotFromCsvTabs(
      FALLBACK_CATEGORIES_CSV,
      FALLBACK_CANDIDATES_CSV,
      FALLBACK_SETTINGS_CSV,
    );
    cachedResult = {
      config: fallback,
      source: "fallback",
      expiresAt: now + 10_000,
    };
    return { config: fallback, source: "fallback" };
  }
}
