/** Plan/Aktual pair for one Departemen+Jabatan row (parallel to MASTER_DATA). */
export interface SiteRow {
  plan: number;
  aktual: number;
}

/** Everything persisted for a single site's currently-active data. */
export interface SiteData {
  bulan: string; // "YYYY-MM"
  rows: SiteRow[];
  updatedAt: string | null;
}

/** One saved snapshot of a site's rows, kept for the Riwayat Versi tab. */
export interface SiteVersion {
  id: string;
  label: string;
  bulan: string;
  savedAt: string;
  rows: SiteRow[];
}

export interface UploadResult {
  fileName: string;
  matched: number;
  total: number;
  unmatched: { dept: string; jabatan: string }[];
}

export interface MutasiRecord {
  nrp: string;
  nama: string;
  jabatan: string;
  siteAsal: string;
  siteTujuan: string;
  catatan: string;
}

export interface RekrutmenRecord {
  nama: string;
  jabatan: string;
  siteTujuan: string;
  catatan: string;
}

export interface UploadMeta {
  fileName: string;
  uploadedAt: string;
  count: number;
}

export interface UploadHistoryEntry<T> {
  id: string;
  fileName: string;
  uploadedAt: string;
  count: number;
  records: T[];
}

export interface MutasiFilters {
  nrp: string;
  nama: string;
  jabatan: string;
  siteAsal: string;
  siteTujuan: string;
}

export interface RekrutmenFilters {
  nama: string;
  jabatan: string;
  siteTujuan: string;
}

export type TabKey =
  | "input"
  | "dashboard"
  | "all-sites"
  | "mutasi"
  | "rekrutmen"
  | "report"
  | "history";

export interface DeviationRow {
  dept: string;
  jabatan: string;
  plan: number;
  aktual: number;
  dev: number;
}

export interface Aggregates {
  totalPlan: number;
  totalAktual: number;
  totalDev: number;
  countMinus: number;
  countPlus: number;
  countZero: number;
  sumMinus: number;
  sumPlus: number;
  byDept: Record<string, { plan: number; aktual: number }>;
}

export interface NeedRow {
  site: string;
  jabatan: string;
  kebutuhan: number;
}

export interface RecruitmentNeedRow extends NeedRow {
  sudah: number;
  sisa: number;
}

export interface CombinedNeedRow extends NeedRow {
  mutasiMasuk: number;
  rekrutmenMasuk: number;
  totalTerpenuhi: number;
  sisa: number;
}
