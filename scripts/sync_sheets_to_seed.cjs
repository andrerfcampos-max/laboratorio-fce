#!/usr/bin/env node
/**
 * Sincroniza a planilha oficial do Google Sheets para src/data/seedData.ts.
 * Uso: node scripts/sync_sheets_to_seed.cjs
 */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT_DIR = path.resolve(__dirname, "..");

function loadEnv() {
  const env = { ...process.env };
  for (const filename of [".env.local", ".env"]) {
    const filePath = path.join(ROOT_DIR, filename);
    if (!fs.existsSync(filePath)) continue;
    for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([^#=]+?)\s*=\s*(.*)\s*$/);
      if (!m) continue;
      let val = m[2].trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!env[m[1].trim()]) env[m[1].trim()] = val;
    }
  }
  return env;
}

function b64u(obj) {
  return Buffer.from(typeof obj === "string" ? obj : JSON.stringify(obj)).toString(
    "base64url"
  );
}

function normalizeCabinetCode(raw) {
  const val = (raw || "").trim();
  if (!val) return "AG02";
  if (/^C1$/i.test(val)) return "C01";
  if (/^C2$/i.test(val)) return "C02";
  return val;
}

function resolveMapZoneId(cabinetCode, sectorName) {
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

function inferGHSHazards(riskClass, handling) {
  const text = `${riskClass} ${handling}`.toLowerCase();
  const hazards = new Set();
  if (text.includes("inflam") || text.includes("combustível") || text.includes("peróxid"))
    hazards.add("flammable");
  if (
    text.includes("corrosivo") ||
    text.includes("ácido forte") ||
    text.includes("ácido inorgânico forte") ||
    text.includes("ácido orgânico forte") ||
    text.includes("base forte")
  )
    hazards.add("corrosive");
  if (
    text.includes("tóxico") ||
    text.includes("toxico") ||
    text.includes("hn3") ||
    text.includes("hcn") ||
    text.includes("carcinog")
  )
    hazards.add("toxic");
  if (
    text.includes("irritante") ||
    text.includes("nocivo") ||
    text.includes("sensibilizante")
  )
    hazards.add("irritant");
  if (text.includes("oxidante")) hazards.add("oxidizer");
  if (
    text.includes("reprodutivo") ||
    text.includes("carcinog") ||
    text.includes("mutag") ||
    text.includes("cobalto")
  )
    hazards.add("health");
  if (text.includes("ambiental") || text.includes("aquátic"))
    hazards.add("environment");
  return Array.from(hazards);
}

(async () => {
  const env = loadEnv();
  const email = env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const rawKey = env.GOOGLE_PRIVATE_KEY;
  const sheetId = env.GOOGLE_SHEETS_ID;

  if (!email || !rawKey || !sheetId) {
    console.error("Credenciais do Google Sheets ausentes no .env.local.");
    process.exit(1);
  }

  const key = rawKey.replace(/\\n/g, "\n");
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64u({ alg: "RS256", typ: "JWT" })}.${b64u({
    iss: email,
    scope: "https://www.googleapis.com/auth/spreadsheets.readonly",
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now,
  })}`;
  const jwt = `${unsigned}.${crypto
    .createSign("RSA-SHA256")
    .update(unsigned)
    .sign(key, "base64url")}`;

  const tokRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });
  const tokData = await tokRes.json();
  if (!tokRes.ok) {
    console.error("Erro OAuth:", tokData);
    process.exit(1);
  }

  const fetchRange = async (range) => {
    const r = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodeURIComponent(
        range
      )}`,
      { headers: { Authorization: `Bearer ${tokData.access_token}` } }
    );
    const d = await r.json();
    if (!r.ok) throw new Error(JSON.stringify(d));
    return d.values || [];
  };

  const [invRaw, mapRaw] = await Promise.all([
    fetchRange("'2_Inventario_Geral'!A1:Q1500"),
    fetchRange("'3_Mapa_Armarios'!A1:J100"),
  ]);

  const cabinetByCode = new Map();
  const cabinets = [];
  for (const row of mapRaw.slice(7)) {
    const code = (row[1] || "").trim();
    if (!code) continue;
    const normCode = normalizeCabinetCode(code);
    const sector = (row[2] || "").trim() || "Geral";
    const purpose = (row[3] || "").trim();
    const accessStatus = (row[4] || "").trim() || "Uso Coletivo";
    const info = {
      code: normCode,
      sector,
      purpose,
      accessStatus,
      mapZoneId: resolveMapZoneId(normCode, sector),
    };
    cabinets.push(info);
    cabinetByCode.set(normCode.toUpperCase(), info);
  }

  const sheetLocations = new Map();
  const ensureLocation = (cabinetRaw, shelfRaw) => {
    const cabCode = normalizeCabinetCode(cabinetRaw || "AG02");
    const shelf = (shelfRaw || "Geral").trim();
    const locId = `loc-${cabCode.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${shelf
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}`;
    if (!sheetLocations.has(locId)) {
      const cab = cabinetByCode.get(cabCode.toUpperCase());
      const sector = cab?.sector || "Armários Grandes (AG)";
      const mapZoneId = cab?.mapZoneId || resolveMapZoneId(cabCode, sector);
      sheetLocations.set(locId, {
        id: locId,
        code: `${cabCode}-${shelf}`.replace(/\s+/g, ""),
        sector,
        furniture: cab
          ? `${cab.code} (${cab.purpose || cab.accessStatus})`
          : cabCode,
        subdivision: /^P\d+/i.test(shelf) ? `Prateleira ${shelf}` : shelf,
        mapZoneId,
      });
    }
    return locId;
  };

  for (const cab of cabinets) {
    ensureLocation(cab.code, "Geral");
  }

  const reagentItems = [];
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
    const ghsHazards = inferGHSHazards(
      riskClass,
      `${incompatibilities} ${fispqNotes}`
    );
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
      ...(formula ? { synonyms: formula } : {}),
      ...(cas && cas !== "-" ? { casNumber: cas } : {}),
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

  const outContent = `// Arquivo gerado/atualizado a partir da planilha oficial:
// Gestao_Inventario_Segregacao_Reagentes_FCTS_UnB
// Sincronizado em: ${new Date().toISOString()} (${reagentItems.length} reagentes, ${totalFlasks} frascos conferidos, ${cabinets.length} armários)

import { LabItem, LabLocation, PracticalKit } from "@/types/lab";
import {
  EQUIPMENT_AND_GLASSWARE_ITEMS,
  FIXED_LOCATIONS,
  INITIAL_ALERTS,
  MAP_ZONES,
} from "@/data/equipmentAndGlassware";

export { MAP_ZONES, INITIAL_ALERTS };

const SHEET_LOCATIONS: LabLocation[] = ${JSON.stringify(
    Array.from(sheetLocations.values()),
    null,
    2
  )};

export const INITIAL_LOCATIONS: LabLocation[] = [
  ...SHEET_LOCATIONS,
  ...FIXED_LOCATIONS,
];

const SHEET_REAGENTS: LabItem[] = ${JSON.stringify(reagentItems, null, 2)};

export const INITIAL_ITEMS: LabItem[] = [
  ...SHEET_REAGENTS,
  ...EQUIPMENT_AND_GLASSWARE_ITEMS,
];

export const PRACTICAL_KITS: PracticalKit[] = [
  {
    id: "kit-01",
    title: "Prática 01 — Coliformes Totais, Termotolerantes e Salmonella",
    discipline: "Microbiologia de Alimentos",
    professor: "Docentes FCE/UnB",
    description:
      "Roteiro completo de controle higiênico-sanitário de alimentos (NMP em tubos múltiplos e isolamento seletivo).",
    itemCodes: [
      "FCE-R-0048",
      "FCE-R-0043",
      "FCE-R-0046",
      "FCE-R-0029",
      "FCE-R-0023",
      "FCE-R-0030",
      "FCE-R-0089",
      "FCE-E-0007",
      "FCE-E-0011",
      "FCE-V-0008",
    ],
  },
  {
    id: "kit-02",
    title: "Prática 02 — Proteína Bruta (Kjeldahl), Umidade e Cinzas",
    discipline: "Bromatologia e Composição de Alimentos",
    professor: "Docentes FCE/UnB",
    description:
      "Composição centesimal oficial (IAL/AOAC): secagem a 105°C, incineração e destilação de nitrogênio total.",
    itemCodes: [
      "FCE-R-0005",
      "FCE-R-0101",
      "FCE-R-0104",
      "FCE-R-0097",
      "FCE-E-0001",
      "FCE-E-0005",
      "FCE-E-0010",
      "FCE-V-0009",
      "FCE-V-0010",
    ],
  },
  {
    id: "kit-03",
    title: "Prática 03 — Acidez Titulável, pH, °Brix e Açúcares Redutores",
    discipline: "Tecnologia de Frutas, Hortaliças e Leite",
    professor: "Docentes FCE/UnB",
    description:
      "Controle de qualidade físico-químico de polpas, néctares e leite fluido (Fehling, refratometria e potenciometria).",
    itemCodes: [
      "FCE-R-0072",
      "FCE-R-0041",
      "FCE-R-0099",
      "FCE-R-0106",
      "FCE-R-0039",
      "FCE-R-0073",
      "FCE-E-0003",
      "FCE-E-0004",
      "FCE-V-0002",
    ],
  },
  {
    id: "kit-04",
    title: "Prática 04 — Coloração de Gram e Microscopia de Leveduras/Bactérias",
    discipline: "Microbiologia Geral e de Alimentos",
    professor: "Docentes FCE/UnB",
    description:
      "Diferenciação morfotintorial de bactérias Gram-positivas e Gram-negativas isoladas de alimentos.",
    itemCodes: [
      "FCE-R-0110",
      "FCE-R-0082",
      "FCE-R-0075",
      "FCE-R-0039",
      "FCE-E-0012",
    ],
  },
];
`;

  const seedPath = path.join(ROOT_DIR, "src", "data", "seedData.ts");
  fs.writeFileSync(seedPath, outContent, "utf8");
  console.log(
    `[SyncSheets] ✅ seedData.ts atualizado com ${reagentItems.length} reagentes (${totalFlasks} frascos) e ${cabinets.length} armários.`
  );
})();
