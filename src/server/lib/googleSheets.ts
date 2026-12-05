/**
 * Zero-dependency Google Sheets REST API v4 client for Cloudflare Workers.
 * Uses Web Crypto RS256 service-account JWTs and writes blind-judging rows (columns A-I)
 * with valueInputOption=RAW so student text can never execute as a formula and judge grades
 * in columns J-O are never overwritten.
 */

import type { Bindings } from "../env";

export type SheetsConfig = {
  clientEmail: string;
  privateKey: string;
  spreadsheetId: string;
  tabName: string;
};

export type JudgingSheetRow = {
  teamName: string;
  projectName: string;
  about: string;
  why: string;
  partnerIntegration: string;
  liveUrl: string;
  demoUrl: string;
  githubUrl: string;
  status: "Finalized" | "Draft";
};

export type SheetsSyncResult = {
  synced: number;
  added: number;
  updated: number;
  sheetUrl: string;
};

const SHEETS_SCOPE = "https://www.googleapis.com/auth/spreadsheets";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SHEETS_API = "https://sheets.googleapis.com/v4/spreadsheets";

let cachedToken: { email: string; token: string; expiresAt: number } | null = null;

export function readSheetsConfig(env: Partial<Bindings>): SheetsConfig | null {
  const clientEmail = env.GOOGLE_SHEETS_CLIENT_EMAIL?.trim();
  const privateKey = env.GOOGLE_SHEETS_PRIVATE_KEY?.trim();
  const spreadsheetId = env.GOOGLE_SHEETS_SPREADSHEET_ID?.trim();
  if (!clientEmail || !privateKey || !spreadsheetId) return null;
  const tabName = env.GOOGLE_SHEETS_TAB_NAME?.trim() || "Judging";
  return { clientEmail, privateKey, spreadsheetId, tabName };
}

export function spreadsheetUrl(spreadsheetId: string): string {
  return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(spreadsheetId)}/edit`;
}

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]!);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function pemToDer(pem: string): ArrayBuffer {
  const normalized = pem.replace(/\\n/g, "\n").replace(/-----[A-Z ]+-----/g, "").replace(/\s+/g, "");
  const bin = atob(normalized);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

export async function signServiceAccountJwt(clientEmail: string, privateKeyPem: string, nowSec = Math.floor(Date.now() / 1000)): Promise<string> {
  const enc = new TextEncoder();
  const header = base64Url(enc.encode(JSON.stringify({ alg: "RS256", typ: "JWT" })));
  const claim = base64Url(
    enc.encode(
      JSON.stringify({
        iss: clientEmail,
        scope: SHEETS_SCOPE,
        aud: TOKEN_URL,
        iat: nowSec,
        exp: nowSec + 3600,
      }),
    ),
  );
  const signingInput = `${header}.${claim}`;
  const key = await crypto.subtle.importKey("pkcs8", pemToDer(privateKeyPem), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, [
    "sign",
  ]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, enc.encode(signingInput));
  return `${signingInput}.${base64Url(new Uint8Array(sig))}`;
}

async function getAccessToken(config: SheetsConfig, fetchImpl: typeof fetch): Promise<string> {
  const nowMs = Date.now();
  if (cachedToken && cachedToken.email === config.clientEmail && cachedToken.expiresAt > nowMs + 60_000) {
    return cachedToken.token;
  }
  const assertion = await signServiceAccountJwt(config.clientEmail, config.privateKey);
  const res = await fetchImpl(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }).toString(),
  });
  if (!res.ok) throw new Error(`Sheets token exchange failed (${res.status})`);
  const data = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) throw new Error("Sheets token missing access_token");
  cachedToken = {
    email: config.clientEmail,
    token: data.access_token,
    expiresAt: nowMs + (data.expires_in ?? 3600) * 1000,
  };
  return data.access_token;
}

function escapeSheetName(name: string): string {
  return `'${name.replaceAll("'", "''")}'`;
}

export function buildJudgingHeaders(partnerName: string): string[] {
  return [
    "Team",
    "Project name",
    "1. About",
    "2. Why this project?",
    `3. How they used ${partnerName}`,
    "Project link",
    "Project demo",
    "GitHub link",
    "Status",
    `Technical & ${partnerName} API (/40)`,
    "Creativity (/20)",
    "Campus Impact (/20)",
    "Demo (/20)",
    "Total (/100)",
    "Judge Notes",
  ];
}

export function buildJudgingRowValues(row: JudgingSheetRow): string[] {
  return [
    row.teamName,
    row.projectName,
    row.about,
    row.why,
    row.partnerIntegration,
    row.liveUrl,
    row.demoUrl,
    row.githubUrl,
    row.status,
  ];
}

export function totalFormulaForRow(rowNumber: number): string {
  return `=IF(COUNTA(J${rowNumber}:M${rowNumber})=0,"",SUM(J${rowNumber}:M${rowNumber}))`;
}

/** One tab per event, so a team in the next hackathon can never take over a row judges already graded. */
export function judgingTabName(base: string, eventSlug: string): string {
  return `${base} ${eventSlug}`.slice(0, 100);
}

/**
 * Computes idempotent Google Sheets updates:
 * - Writes A1:O1 header if the sheet is empty
 * - Updates existing teams strictly in A{r}:I{r} (leaving judge scores/notes in J:O untouched)
 * - New teams are appended by Google itself (see syncJudgingSheet), never written to a row number we guessed,
 *   so two syncs running at once can't write over each other's rows.
 */
export function planSheetUpdates(
  tabName: string,
  partnerName: string,
  existingColA: string[],
  rows: JudgingSheetRow[],
): {
  rawUpdates: Array<{ range: string; values: string[][] }>;
  newRows: string[][];
  added: number;
  updated: number;
} {
  const sheet = escapeSheetName(tabName);
  const rawUpdates: Array<{ range: string; values: string[][] }> = [];
  const newRows: string[][] = [];

  if (!existingColA[0]?.trim()) {
    rawUpdates.push({ range: `${sheet}!A1:O1`, values: [buildJudgingHeaders(partnerName)] });
  }

  const rowByTeam = new Map<string, number>();
  for (let i = 1; i < existingColA.length; i++) {
    const name = existingColA[i]?.trim().toLowerCase();
    if (name && !rowByTeam.has(name)) rowByTeam.set(name, i + 1);
  }

  const seen = new Set<string>();
  let updated = 0;
  for (const row of rows) {
    const key = row.teamName.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const existingRow = rowByTeam.get(key);
    const values = buildJudgingRowValues(row);
    if (existingRow) {
      rawUpdates.push({ range: `${sheet}!A${existingRow}:I${existingRow}`, values: [values] });
      updated += 1;
    } else newRows.push(values);
  }

  return { rawUpdates, newRows, added: newRows.length, updated };
}

/** "'Judging x'!A5:I7" -> 5. */
export function firstRowOf(updatedRange: string): number | null {
  const match = /![A-Z]+(\d+)(?::[A-Z]+\d+)?$/.exec(updatedRange);
  return match ? Number(match[1]) : null;
}

async function ensureTabExists(config: SheetsConfig, token: string, fetchImpl: typeof fetch): Promise<void> {
  const metaUrl = `${SHEETS_API}/${encodeURIComponent(config.spreadsheetId)}?fields=sheets.properties.title`;
  const res = await fetchImpl(metaUrl, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`Sheets metadata read failed (${res.status})`);
  const meta = (await res.json()) as { sheets?: Array<{ properties?: { title?: string } }> };
  const exists = (meta.sheets ?? []).some((s) => s.properties?.title === config.tabName);
  if (exists) return;

  const createRes = await fetchImpl(`${SHEETS_API}/${encodeURIComponent(config.spreadsheetId)}:batchUpdate`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      requests: [{ addSheet: { properties: { title: config.tabName, gridProperties: { frozenRowCount: 1 } } } }],
    }),
  });
  if (!createRes.ok) throw new Error(`Sheets tab creation failed (${createRes.status})`);
}

async function readColumnA(config: SheetsConfig, token: string, fetchImpl: typeof fetch): Promise<string[]> {
  const range = encodeURIComponent(`${escapeSheetName(config.tabName)}!A:A`);
  const res = await fetchImpl(`${SHEETS_API}/${encodeURIComponent(config.spreadsheetId)}/values/${range}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Sheets column read failed (${res.status})`);
  const data = (await res.json()) as { values?: string[][] };
  return (data.values ?? []).map((r) => r[0] ?? "");
}

async function batchUpdateValues(
  config: SheetsConfig,
  token: string,
  valueInputOption: "RAW" | "USER_ENTERED",
  data: Array<{ range: string; values: string[][] }>,
  fetchImpl: typeof fetch,
): Promise<void> {
  if (data.length === 0) return;
  const res = await fetchImpl(`${SHEETS_API}/${encodeURIComponent(config.spreadsheetId)}/values:batchUpdate`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ valueInputOption, data }),
  });
  if (!res.ok) throw new Error(`Sheets batchUpdate failed (${res.status})`);
}

async function appendRows(config: SheetsConfig, token: string, rows: string[][], fetchImpl: typeof fetch): Promise<number | null> {
  if (rows.length === 0) return null;
  const range = encodeURIComponent(`${escapeSheetName(config.tabName)}!A:I`);
  const res = await fetchImpl(
    `${SHEETS_API}/${encodeURIComponent(config.spreadsheetId)}/values/${range}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ values: rows }),
    },
  );
  if (!res.ok) throw new Error(`Sheets append failed (${res.status})`);
  const data = (await res.json()) as { updates?: { updatedRange?: string } };
  return firstRowOf(data.updates?.updatedRange ?? "");
}

export async function syncJudgingSheet(
  config: SheetsConfig,
  partnerName: string,
  rows: JudgingSheetRow[],
  fetchImpl: typeof fetch = fetch,
): Promise<SheetsSyncResult> {
  const token = await getAccessToken(config, fetchImpl);
  await ensureTabExists(config, token, fetchImpl);
  const existingColA = await readColumnA(config, token, fetchImpl);
  const plan = planSheetUpdates(config.tabName, partnerName, existingColA, rows);

  await batchUpdateValues(config, token, "RAW", plan.rawUpdates, fetchImpl);
  // Student text only ever goes in as RAW. The one USER_ENTERED write is our own Total formula.
  const firstNew = await appendRows(config, token, plan.newRows, fetchImpl);
  if (firstNew !== null) {
    const sheet = escapeSheetName(config.tabName);
    const formulas = plan.newRows.map((_, i) => ({ range: `${sheet}!N${firstNew + i}`, values: [[totalFormulaForRow(firstNew + i)]] }));
    await batchUpdateValues(config, token, "USER_ENTERED", formulas, fetchImpl);
  }

  return {
    synced: rows.length,
    added: plan.added,
    updated: plan.updated,
    sheetUrl: spreadsheetUrl(config.spreadsheetId),
  };
}
