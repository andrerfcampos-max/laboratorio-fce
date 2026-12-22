import crypto from "crypto";
import {
  EQUIPMENT_AND_GLASSWARE_ITEMS,
  FIXED_LOCATIONS,
} from "@/data/equipmentAndGlassware";
import { GHSHazard, LabItem, LabLocation } from "@/types/lab";

export interface CabinetInfo {
  code: string;
  sector: string;
  purpose: string;
  accessStatus: string;
  rules: string;
  mapZoneId: string;
}

export interface SheetSyncResult {
  items: LabItem[];
  locations: LabLocation[];
  cabinets: CabinetInfo[];
  stats: {
    reagentsCount: number;
    reagentsFlasks: number;
    cabinetsCount: number;
    equipmentAndGlasswareCount: number;
  };
  syncedAt: string;
}

function base64Url(input: string | object): string {
  const str = typeof input === "string" ? input : JSON.stringify(input);
  return Buffer.from(str).toString("base64url");
}

function normalizeCabinetCode(raw: string): string {
  const val = raw.trim();
  if (!val) return "AG02";
  if (/^C1$/i.test(val)) return "C01";
  if (/^C2$/i.test(val)) return "C02";
  return val;
}

function resolveMapZoneId(cabinetCode: string, sectorName: string): string {
  const c = cabinetCode.toUpperCase();
  const s = sectorName.toLowerCase();
  if (c.startsWith("MICRO") || s.includes("microbiologia")) return "zone-micro";
  if (c.startsWith("AG") || s.includes("armários grandes")) return "zone-ag";
  if (c === "C01" || c === "C02" || c === "C1" || c === "C2" || s.includes("zona c"))
    return "zone-zona-c";
  if (c.startsWith("CF") || s.includes("corta-fogo")) return "zone-cf01";
  if (c.startsWith("A") || s.includes("zona a")) return "zone-zona-a";
  if (c.startsWith("B") || s.includes("zona b")) return "zone-zona-b";
  if (c.startsWith("D") || s.includes("zona d")) return "zone-zona-d";
  return "zone-ag";
}

function inferGHSHazards(riskClass: string, handling: string): GHSHazard[] {
  const text = `${riskClass} ${handling}`.toLowerCase();
  const hazards = new Set<GHSHazard>();

  if (text.includes("inflam") || text.includes("combustível") || text.includes("peróxid")) {
    hazards.add("flammable");
  }
  if (
    text.includes("corrosivo") ||
    text.includes("ácido forte") ||
    text.includes("ácido inorgânico forte") ||
    text.includes("ácido orgânico forte") ||
    text.includes("base forte")
  ) {
    hazards.add("corrosive");
  }
  if (
    text.includes("tóxico") ||
    text.includes("toxico") ||
    text.includes("hn3") ||
    text.includes("hcn") ||
    text.includes("carcinog")
  ) {
    hazards.add("toxic");
  }
  if (
    text.includes("irritante") ||
    text.includes("nocivo") ||
    text.includes("sensibilizante")
  ) {
    hazards.add("irritant");
  }
  if (text.includes("oxidante")) {
    hazards.add("oxidizer");
  }
  if (
    text.includes("reprodutivo") ||
    text.includes("carcinog") ||
    text.includes("mutag") ||
    text.includes("cobalto")
  ) {
    hazards.add("health");
  }
  if (text.includes("ambiental") || text.includes("aquátic")) {
    hazards.add("environment");
  }

  return Array.from(hazards);
}

async function getGoogleAccessToken(): Promise<string> {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
  const rawKey = process.env.GOOGLE_PRIVATE_KEY?.trim();

  if (!email || !rawKey) {
    throw new Error(
      "Credenciais do Google Sheets não configuradas (GOOGLE_SERVICE_ACCOUNT_EMAIL / GOOGLE_PRIVATE_KEY)."
    );
  }

  const privateKey = rawKey.replace(/^"|"$/g, "").replace(/\\n/g, "\n");
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${base64Url({ alg: "RS256", typ: "JWT" })}.${base64Url({
    iss: email,
    scope: "https://www.googleapis.com/auth/spreadsheets.readonly",
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now,
  })}`;

  const signature = crypto
    .createSign("RSA-SHA256")
    .update(unsigned)
    .sign(privateKey, "base64url");

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${signature}`,
    }),
    cache: "no-store",
  });

  const tokenJson = await tokenRes.json();
  if (!tokenRes.ok || !tokenJson.access_token) {
    throw new Error(
      `Falha ao autenticar no Google OAuth: ${tokenJson.error_description || tokenRes.status}`
    );
  }

  return tokenJson.access_token;
}

export async function syncFromOfficialGoogleSheet(): Promise<SheetSyncResult> {
  const sheetId =
    process.env.GOOGLE_SHEETS_ID?.trim() ||
    "153NgwNEVIG-aNMSU7JrtYDgKjsGKjARNOoHDojfqaZ8";

  const accessToken = await getGoogleAccessToken();

  const fetchRange = async (range: string): Promise<string[][]> => {
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      sheetId
    )}/values/${encodeURIComponent(range)}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(
        `Erro ao ler planilha (${res.status}): ${data?.error?.message || "Acesso negado"}`
      );
    }
    return Array.isArray(data.values) ? data.values : [];
  };

  const [invRaw, mapRaw] = await Promise.all([
    fetchRange("'2_Inventario_Geral'!A1:Q1500"),
    fetchRange("'3_Mapa_Armarios'!A1:J100"),
  ]);

  // 1. Parsear 3_Mapa_Armarios (cabeçalho na linha 7 -> índice 6)
  const cabinets: CabinetInfo[] = [];
  const cabinetByCode = new Map<string, CabinetInfo>();

  for (const row of mapRaw.slice(7)) {
    const code = (row[1] || "").trim();
    if (!code) continue;
    const normCode = normalizeCabinetCode(code);
    const sector = (row[2] || "").trim() || "Geral";
    const purpose = (row[3] || "").trim();
    const accessStatus = (row[4] || "").trim() || "Uso Coletivo";
    const rules = (row[5] || "").trim();
    const info: CabinetInfo = {
      code: normCode,
      sector,
      purpose,
      accessStatus,
      rules,
      mapZoneId: resolveMapZoneId(normCode, sector),
    };
    cabinets.push(info);
    cabinetByCode.set(normCode.toUpperCase(), info);
  }

  // 2. Criar localizações base para cada armário + combinações (Armário, Prateleira)
  const locationsMap = new Map<string, LabLocation>();
  for (const loc of FIXED_LOCATIONS) {
    locationsMap.set(loc.id, loc);
  }

  const ensureLocation = (cabinetRaw: string, shelfRaw: string): string => {
    const cabCode = normalizeCabinetCode(cabinetRaw || "AG02");
    const shelf = (shelfRaw || "Geral").trim();
    const locId = `loc-${cabCode.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${shelf
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}`;

    if (!locationsMap.has(locId)) {
      const cab = cabinetByCode.get(cabCode.toUpperCase());
      const sector = cab?.sector || "Armários Grandes (AG)";
      const mapZoneId = cab?.mapZoneId || resolveMapZoneId(cabCode, sector);
      locationsMap.set(locId, {
        id: locId,
        code: `${cabCode}-${shelf}`.replace(/\s+/g, ""),
        sector,
        furniture: cab ? `${cab.code} (${cab.purpose || cab.accessStatus})` : cabCode,
        subdivision: /^P\d+/i.test(shelf) ? `Prateleira ${shelf}` : shelf,
        mapZoneId,
      });
    }
    return locId;
  };

  for (const cab of cabinets) {
    ensureLocation(cab.code, "Geral");
  }

  // 3. Parsear 2_Inventario_Geral (cabeçalho na linha 5 -> índice 4)
  const reagentItems: LabItem[] = [];
  let totalFlasks = 0;

  for (const row of invRaw.slice(5)) {
    const name = (row[0] || "").trim();
    if (!name) continue;

    const idx = reagentItems.length + 1;
    const formula = (row[1] || "").trim();
    const cas = (row[2] || "").trim();
    const riskClass = (row[3] || "").trim() || "Reagente Químico";
    const incompatibilities = (row[4] || "").trim();
    const qtyNum = Number(String(row[5] || "0").replace(",", "."));
    const quantity = Number.isFinite(qtyNum) && qtyNum >= 0 ? qtyNum : 0;
    const cabinet = (row[6] || "").trim() || "AG02";
    const shelf = (row[7] || "").trim() || "P1";
    const correctiveNotes = (row[8] || "").trim();
    const fispqNotes = (row[9] || "").trim();

    totalFlasks += quantity;

    const locationId = ensureLocation(cabinet, shelf);
    const ghsHazards = inferGHSHazards(riskClass, `${incompatibilities} ${fispqNotes}`);
    const isControlled =
      /hn3|hcn|azida|cianeto|peróxido|éter etílico|ácido sulfúrico|ácido nítrico|ácido clorídrico/i.test(
        `${name} ${riskClass}`
      );

    const storageParts = [
      incompatibilities ? `Incompatibilidades: ${incompatibilities}.` : "",
      correctiveNotes,
    ].filter(Boolean);

    reagentItems.push({
      id: `reag-sheet-${String(idx).padStart(4, "0")}`,
      code: `FCE-R-${String(idx).padStart(4, "0")}`,
      category: "reagent",
      name,
      presentation: formula ? `Fórmula: ${formula}` : "Frasco de laboratório",
      purityOrBrand: riskClass,
      synonyms: formula || undefined,
      casNumber: cas && cas !== "-" ? cas : undefined,
      chemicalNature: riskClass,
      ghsHazards,
      isControlled,
      quantity,
      unitLabel: "frasco(s)",
      status: quantity === 0 ? "empty" : "available",
      locationId,
      storageRule:
        storageParts.join(" ") ||
        "Armazenar conforme compatibilidade química BPL.",
      observations:
        fispqNotes ||
        correctiveNotes ||
        "Item sincronizado da planilha oficial do laboratório.",
    });
  }

  return {
    items: [...reagentItems, ...EQUIPMENT_AND_GLASSWARE_ITEMS],
    locations: Array.from(locationsMap.values()),
    cabinets,
    stats: {
      reagentsCount: reagentItems.length,
      reagentsFlasks: totalFlasks,
      cabinetsCount: cabinets.length,
      equipmentAndGlasswareCount: EQUIPMENT_AND_GLASSWARE_ITEMS.length,
    },
    syncedAt: new Date().toISOString(),
  };
}
