import type { SiteRow } from "./types";

const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export function currentMonthStr(): string {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
}

export function fmtMonth(ym: string | null | undefined): string {
  if (!ym) return "-";
  const [y, m] = ym.split("-");
  const idx = parseInt(m, 10) - 1;
  if (idx < 0 || idx > 11) return ym;
  return `${MONTH_NAMES[idx]} ${y}`;
}

export function fmtNum(n: number | null | undefined): string {
  return (n || 0).toLocaleString("id-ID");
}

export function fmtSigned(n: number | null | undefined): string {
  const v = n || 0;
  return (v > 0 ? "+" : "") + v.toLocaleString("id-ID");
}

export function blankRows(n: number): SiteRow[] {
  return Array.from({ length: n }, () => ({ plan: 0, aktual: 0 }));
}

export function deviationOf(row: SiteRow | undefined): number {
  if (!row) return 0;
  return (row.aktual || 0) - (row.plan || 0);
}

export function parseNumeric(value: unknown): number {
  return parseFloat(String(value ?? "").replace(/[^\d.-]/g, "")) || 0;
}
