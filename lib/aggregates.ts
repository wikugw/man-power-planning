import { MASTER_DATA, MASTER_ROW_COUNT, normText } from "./master-data";
import type {
  Aggregates,
  CombinedNeedRow,
  DeviationRow,
  MutasiRecord,
  NeedRow,
  RecruitmentNeedRow,
  RekrutmenRecord,
  SiteRow,
} from "./types";

export function getDeviationRowsFor(rows: SiteRow[]): DeviationRow[] {
  const out: DeviationRow[] = [];
  for (let i = 0; i < MASTER_ROW_COUNT; i++) {
    const r = rows[i] || { plan: 0, aktual: 0 };
    const dev = (r.aktual || 0) - (r.plan || 0);
    if (dev !== 0) {
      out.push({
        dept: MASTER_DATA[i].dept,
        jabatan: MASTER_DATA[i].jabatan,
        plan: r.plan || 0,
        aktual: r.aktual || 0,
        dev,
      });
    }
  }
  return out;
}

export function computeAggregatesFor(rows: SiteRow[]): Aggregates {
  let totalPlan = 0,
    totalAktual = 0,
    countMinus = 0,
    countPlus = 0,
    countZero = 0,
    sumMinus = 0,
    sumPlus = 0;
  const byDept: Aggregates["byDept"] = {};

  for (let i = 0; i < MASTER_ROW_COUNT; i++) {
    const r = rows[i] || { plan: 0, aktual: 0 };
    const dev = (r.aktual || 0) - (r.plan || 0);
    totalPlan += r.plan || 0;
    totalAktual += r.aktual || 0;
    if (dev < 0) {
      countMinus++;
      sumMinus += dev;
    } else if (dev > 0) {
      countPlus++;
      sumPlus += dev;
    } else {
      countZero++;
    }
    const dept = MASTER_DATA[i].dept;
    if (!byDept[dept]) byDept[dept] = { plan: 0, aktual: 0 };
    byDept[dept].plan += r.plan || 0;
    byDept[dept].aktual += r.aktual || 0;
  }

  return {
    totalPlan,
    totalAktual,
    totalDev: totalAktual - totalPlan,
    countMinus,
    countPlus,
    countZero,
    sumMinus,
    sumPlus,
    byDept,
  };
}

/** Kebutuhan (deviasi minus) per site+jabatan, digabung lintas semua site terdaftar. */
export function computeKebutuhanRows(
  sitesList: string[],
  rowsForSite: (site: string) => SiteRow[]
): NeedRow[] {
  const needRows: NeedRow[] = [];
  sitesList.forEach((site) => {
    const rows = rowsForSite(site);
    const byJabatan: Record<string, NeedRow> = {};
    getDeviationRowsFor(rows)
      .filter((d) => d.dev < 0)
      .forEach((d) => {
        const key = normText(d.jabatan);
        if (!byJabatan[key]) byJabatan[key] = { site, jabatan: d.jabatan, kebutuhan: 0 };
        byJabatan[key].kebutuhan += Math.abs(d.dev);
      });
    Object.values(byJabatan).forEach((entry) => needRows.push(entry));
  });
  return needRows;
}

function countByTujuanJabatan(
  records: { siteTujuan: string; jabatan: string }[]
): Record<string, number> {
  const map: Record<string, number> = {};
  records.forEach((r) => {
    const key = normText(r.siteTujuan) + "||" + normText(r.jabatan);
    map[key] = (map[key] || 0) + 1;
  });
  return map;
}

/** Kebutuhan dikurangi mutasi masuk saja. sisa > 0 -> belum tertutup mutasi. */
export function computeGlobalRecruitmentNeeds(
  sitesList: string[],
  rowsForSite: (site: string) => SiteRow[],
  mutasiRecords: MutasiRecord[]
): RecruitmentNeedRow[] {
  const needRows = computeKebutuhanRows(sitesList, rowsForSite);
  const mutasiCountMap = countByTujuanJabatan(mutasiRecords);
  return needRows.map((r) => {
    const key = normText(r.site) + "||" + normText(r.jabatan);
    const sudah = mutasiCountMap[key] || 0;
    return { ...r, sudah, sisa: Math.max(0, r.kebutuhan - sudah) };
  });
}

/** Kebutuhan dikurangi MUTASI + REKRUTMEN — angka akhir sisa yang benar-benar perlu direkrut. */
export function computeCombinedNeeds(
  sitesList: string[],
  rowsForSite: (site: string) => SiteRow[],
  mutasiRecords: MutasiRecord[],
  rekrutmenRecords: RekrutmenRecord[]
): CombinedNeedRow[] {
  const needRows = computeKebutuhanRows(sitesList, rowsForSite);
  const mutasiCountMap = countByTujuanJabatan(mutasiRecords);
  const rekrutmenCountMap = countByTujuanJabatan(rekrutmenRecords);
  return needRows.map((r) => {
    const key = normText(r.site) + "||" + normText(r.jabatan);
    const mutasiMasuk = mutasiCountMap[key] || 0;
    const rekrutmenMasuk = rekrutmenCountMap[key] || 0;
    const totalTerpenuhi = mutasiMasuk + rekrutmenMasuk;
    return {
      ...r,
      mutasiMasuk,
      rekrutmenMasuk,
      totalTerpenuhi,
      sisa: Math.max(0, r.kebutuhan - totalTerpenuhi),
    };
  });
}

export function recommendationFor(dev: number, dept: string): string {
  const jumlah = Math.abs(dev);
  if (dev < 0) {
    return `Kekurangan ${jumlah} orang. Rekomendasi: prioritaskan rekrutmen/mutasi internal untuk posisi ini di Departemen ${dept}, atau ajukan promosi dari talent pool terkait bila tersedia.`;
  }
  if (dev > 0) {
    return `Kelebihan ${jumlah} orang dari plan. Rekomendasi: evaluasi kebutuhan riil, pertimbangkan rotasi/mutasi ke departemen yang kekurangan, atau tinjau ulang rencana penambahan berikutnya.`;
  }
  return "Sesuai plan.";
}
