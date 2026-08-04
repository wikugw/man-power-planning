import { MASTER_DATA, MASTER_JABATAN_MAP, MASTER_KEY_MAP, MASTER_ROW_COUNT, normKey, normText } from "./master-data";
import { fmtMonth, parseNumeric } from "./format";
import type { MutasiRecord, RekrutmenRecord, SiteRow, UploadResult } from "./types";

// `xlsx` is a heavy, browser-only dependency — load it on demand instead of
// bundling it into the initial page script.
async function loadXLSX() {
  const mod = await import("xlsx");
  return mod;
}

async function readFirstSheetRows(file: File): Promise<unknown[][]> {
  const XLSX = await loadXLSX();
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(new Uint8Array(buffer), { type: "array" });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  return XLSX.utils.sheet_to_json(sheet, { header: 1, raw: true, defval: "" }) as unknown[][];
}

/* -------------------------------------------------------------------------
 * Single-site template download / upload
 * ---------------------------------------------------------------------- */

export async function downloadSiteTemplate(site: string, bulan: string, rows: SiteRow[]) {
  const XLSX = await loadXLSX();
  const header = ["Departemen", "Jabatan", "Plan", "Aktual", "Deviasi"];
  const aoa: (string | number)[][] = [header];
  MASTER_DATA.forEach((item, i) => {
    const plan = rows[i]?.plan || 0;
    const aktual = rows[i]?.aktual || 0;
    aoa.push([item.dept, item.jabatan, plan, aktual, aktual - plan]);
  });
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = [{ wch: 26 }, { wch: 42 }, { wch: 10 }, { wch: 10 }, { wch: 10 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "MPP");
  const safeSite = (site || "MPP").replace(/[^a-z0-9]+/gi, "_");
  XLSX.writeFile(wb, `MPP_${safeSite}_${bulan || "data"}.xlsx`);
}

function looksLikeHeader(row: unknown[]): boolean {
  const c2 = parseFloat(String(row[2]));
  const c3 = parseFloat(String(row[3]));
  return Number.isNaN(c2) && Number.isNaN(c3);
}

/** Applies parsed rows (Departemen, Jabatan, Plan, Aktual, ...) onto a copy of `rows`. */
export function applyExcelRows(
  aoa: unknown[][],
  fileName: string,
  rows: SiteRow[]
): { rows: SiteRow[]; result: UploadResult } | { rows: SiteRow[]; result: null; error: string } {
  if (!aoa.length) {
    return { rows, result: null, error: "File kosong atau tidak terbaca." };
  }
  const next = rows.map((r) => ({ ...r }));
  const startIdx = looksLikeHeader(aoa[0]) ? 1 : 0;
  let lastDept = "";
  let matched = 0;
  let total = 0;
  const unmatched: { dept: string; jabatan: string }[] = [];

  for (let r = startIdx; r < aoa.length; r++) {
    const row = aoa[r];
    if (!row || row.every((c) => String(c).trim() === "")) continue;
    let dept = String(row[0] || "").trim();
    const jabatan = String(row[1] || "").trim();
    const planRaw = row[2];
    const aktualRaw = row[3];
    if (!jabatan) continue;
    if (dept) lastDept = dept;
    else dept = lastDept;
    total++;

    let idx = MASTER_KEY_MAP.get(normKey(dept, jabatan));
    if (idx === undefined) {
      const j = MASTER_JABATAN_MAP.get(normText(jabatan));
      if (typeof j === "number") idx = j;
    }
    if (idx === undefined) {
      unmatched.push({ dept, jabatan });
      continue;
    }
    next[idx] = { plan: parseNumeric(planRaw), aktual: parseNumeric(aktualRaw) };
    matched++;
  }

  return { rows: next, result: { matched, total, unmatched, fileName } };
}

export async function handleExcelFile(file: File, rows: SiteRow[]) {
  const aoa = await readFirstSheetRows(file);
  return applyExcelRows(aoa, file.name, rows);
}

/* -------------------------------------------------------------------------
 * Multi-site (bulk) template + import
 * ---------------------------------------------------------------------- */

export async function downloadMultiSiteTemplate() {
  const XLSX = await loadXLSX();
  const numSlots = 10;
  const row1: (string | number)[] = ["", ""];
  const row2: (string | number)[] = ["Departemen", "Jabatan"];
  for (let i = 0; i < numSlots; i++) {
    row1.push("", "ISI NAMA SITE", "");
    row2.push("Plan", "Aktual", "Deviasi");
  }
  const aoa: (string | number)[][] = [row1, row2];
  MASTER_DATA.forEach((item) => {
    const row: (string | number)[] = [item.dept, item.jabatan];
    for (let i = 0; i < numSlots; i++) row.push(0, 0, 0);
    aoa.push(row);
  });
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = [{ wch: 26 }, { wch: 42 }, ...Array(numSlots * 3).fill({ wch: 9 })];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "MPP");
  XLSX.writeFile(wb, "Template_MPP_Banyak_Site.xlsx");
}

export interface BulkImportBlock {
  siteName: string;
  planCol: number;
  aktualCol: number;
}

export interface BulkImportSiteResult {
  siteName: string;
  rows: SiteRow[];
  matched: number;
}

export interface BulkImportOutcome {
  ok: boolean;
  message?: string;
  bulan?: string;
  fileName?: string;
  siteResults?: BulkImportSiteResult[];
  skippedBlank?: number[];
  totalUnmatchedRows?: number;
  matchedCount?: number;
}

export async function readBulkImportFile(file: File): Promise<unknown[][]> {
  return readFirstSheetRows(file);
}

/** Parses the wide multi-site template into per-site row arrays. Pure function, no I/O. */
export function processBulkImport(aoa: unknown[][], bulan: string, fileName: string): BulkImportOutcome {
  if (!aoa || aoa.length < 3) {
    return { ok: false, message: "File terlalu pendek atau bukan format banyak site yang sesuai." };
  }
  const headerRow1 = aoa[0] || [];
  const totalCols = Math.max(headerRow1.length, (aoa[1] || []).length);
  const numBlocks = Math.floor((totalCols - 2) / 3);
  if (numBlocks < 1) {
    return {
      ok: false,
      message:
        'Tidak ditemukan blok Plan/Aktual/Deviasi pada file ini. Gunakan tombol "Unduh Template Banyak Site" untuk format yang sesuai.',
    };
  }

  const blocks: BulkImportBlock[] = [];
  const skippedBlank: number[] = [];
  for (let b = 0; b < numBlocks; b++) {
    const planCol = 2 + b * 3;
    const aktualCol = planCol + 1;
    const deviasiCol = planCol + 2;
    let rawName = "";
    for (const c of [headerRow1[planCol], headerRow1[aktualCol], headerRow1[deviasiCol]]) {
      const v = String(c ?? "").trim();
      if (v && normText(v) !== "isi nama site") {
        rawName = v;
        break;
      }
    }
    if (!rawName) {
      skippedBlank.push(b + 1);
      continue;
    }
    blocks.push({ siteName: rawName, planCol, aktualCol });
  }

  if (!blocks.length) {
    return {
      ok: false,
      message:
        'Semua kolom site masih berjudul "ISI NAMA SITE" atau kosong. Isi dulu nama site pada baris pertama tiap blok, lalu upload ulang.',
    };
  }

  const siteResults: BulkImportSiteResult[] = blocks.map((block) => ({
    siteName: block.siteName,
    rows: Array.from({ length: MASTER_ROW_COUNT }, () => ({ plan: 0, aktual: 0 })),
    matched: 0,
  }));

  let totalUnmatchedRows = 0;
  let lastDept = "";
  for (let r = 2; r < aoa.length; r++) {
    const row = aoa[r];
    if (!row || row.every((c) => String(c).trim() === "")) continue;
    let dept = String(row[0] || "").trim();
    const jabatan = String(row[1] || "").trim();
    if (!jabatan) continue;
    if (dept) lastDept = dept;
    else dept = lastDept;

    let idx = MASTER_KEY_MAP.get(normKey(dept, jabatan));
    if (idx === undefined) {
      const j = MASTER_JABATAN_MAP.get(normText(jabatan));
      if (typeof j === "number") idx = j;
    }
    if (idx === undefined) {
      totalUnmatchedRows++;
      continue;
    }

    blocks.forEach((block, bi) => {
      const plan = parseNumeric(row[block.planCol]);
      const aktual = parseNumeric(row[block.aktualCol]);
      siteResults[bi].rows[idx] = { plan, aktual };
      siteResults[bi].matched++;
    });
  }

  const matchedCount = siteResults.length ? Math.max(...siteResults.map((s) => s.matched)) : 0;

  return {
    ok: true,
    bulan,
    fileName,
    siteResults,
    skippedBlank,
    totalUnmatchedRows,
    matchedCount,
  };
}

export function bulkImportSummary(outcome: BulkImportOutcome): string {
  if (!outcome.ok || !outcome.siteResults) return outcome.message || "";
  const matchedPct = MASTER_ROW_COUNT > 0 ? Math.round(((outcome.matchedCount || 0) / MASTER_ROW_COUNT) * 100) : 0;
  const sites = outcome.siteResults.map((s) => s.siteName).join(", ");
  return `Berhasil mengimpor/memperbarui ${outcome.siteResults.length} site untuk bulan ${fmtMonth(
    outcome.bulan
  )} dari file "${outcome.fileName}": ${sites}. ${outcome.matchedCount} dari ${MASTER_ROW_COUNT} baris Departemen/Jabatan (${matchedPct}%) berhasil dicocokkan.`;
}

/* -------------------------------------------------------------------------
 * Mutasi / Rekrutmen uploads
 * ---------------------------------------------------------------------- */

function findColumnIndex(headerRow: unknown[], candidates: string[]): number {
  for (let i = 0; i < headerRow.length; i++) {
    const h = normText(String(headerRow[i]));
    if (candidates.some((c) => h.includes(c))) return i;
  }
  return -1;
}

export async function readMutasiFile(file: File): Promise<{ records: MutasiRecord[]; fileName: string } | { error: string }> {
  const aoa = await readFirstSheetRows(file);
  if (!aoa.length) return { error: "File kosong atau tidak terbaca." };
  const header = aoa[0];
  let colNRP = findColumnIndex(header, ["nrp"]);
  let colNama = findColumnIndex(header, ["nama"]);
  let colJabatan = findColumnIndex(header, ["jabatan"]);
  let colAsal = findColumnIndex(header, ["site asal", "asal"]);
  let colTujuan = findColumnIndex(header, ["site tujuan", "tujuan"]);
  let colCatatan = findColumnIndex(header, ["progres akhir", "progres", "catatan", "keterangan", "status"]);
  let startRow = 1;
  if (colNRP === -1 && colNama === -1 && colJabatan === -1 && colAsal === -1 && colTujuan === -1 && colCatatan === -1) {
    colNRP = 0;
    colNama = 1;
    colJabatan = 2;
    colAsal = 3;
    colTujuan = 4;
    colCatatan = 5;
    startRow = 0;
  }
  const records: MutasiRecord[] = [];
  for (let r = startRow; r < aoa.length; r++) {
    const row = aoa[r];
    if (!row || row.every((c) => String(c).trim() === "")) continue;
    const nrp = colNRP >= 0 ? String(row[colNRP] ?? "").trim() : "";
    const nama = colNama >= 0 ? String(row[colNama] ?? "").trim() : "";
    const jabatan = colJabatan >= 0 ? String(row[colJabatan] ?? "").trim() : "";
    const siteAsal = colAsal >= 0 ? String(row[colAsal] ?? "").trim() : "";
    const siteTujuan = colTujuan >= 0 ? String(row[colTujuan] ?? "").trim() : "";
    const catatan = colCatatan >= 0 ? String(row[colCatatan] ?? "").trim() : "";
    if (!nama && !jabatan) continue;
    records.push({ nrp, nama, jabatan, siteAsal, siteTujuan, catatan });
  }
  if (!records.length) {
    return {
      error:
        "Tidak ditemukan baris data yang valid. Pastikan kolom NRP, Nama, Jabatan, Site Asal, Site Tujuan, Progres Akhir terisi.",
    };
  }
  return { records, fileName: file.name };
}

export async function readRekrutmenFile(file: File): Promise<{ records: RekrutmenRecord[]; fileName: string } | { error: string }> {
  const aoa = await readFirstSheetRows(file);
  if (!aoa.length) return { error: "File kosong atau tidak terbaca." };
  const header = aoa[0];
  let colNama = findColumnIndex(header, ["nama lengkap", "nama"]);
  let colJabatan = findColumnIndex(header, ["jabatan"]);
  let colTujuan = findColumnIndex(header, ["site tujuan", "tujuan"]);
  let colCatatan = findColumnIndex(header, ["proses akhir", "proses", "catatan", "keterangan", "status"]);
  let startRow = 1;
  if (colNama === -1 && colJabatan === -1 && colTujuan === -1 && colCatatan === -1) {
    colNama = 0;
    colJabatan = 1;
    colTujuan = 2;
    colCatatan = 3;
    startRow = 0;
  }
  const records: RekrutmenRecord[] = [];
  for (let r = startRow; r < aoa.length; r++) {
    const row = aoa[r];
    if (!row || row.every((c) => String(c).trim() === "")) continue;
    const nama = colNama >= 0 ? String(row[colNama] ?? "").trim() : "";
    const jabatan = colJabatan >= 0 ? String(row[colJabatan] ?? "").trim() : "";
    const siteTujuan = colTujuan >= 0 ? String(row[colTujuan] ?? "").trim() : "";
    const catatan = colCatatan >= 0 ? String(row[colCatatan] ?? "").trim() : "";
    if (!nama && !jabatan) continue;
    records.push({ nama, jabatan, siteTujuan, catatan });
  }
  if (!records.length) {
    return {
      error: "Tidak ditemukan baris data yang valid. Pastikan kolom Nama Lengkap, Jabatan, Site Tujuan, Proses Akhir terisi.",
    };
  }
  return { records, fileName: file.name };
}
