"use client";

import { useCallback, useMemo, useState } from "react";
import { MASTER_ROW_COUNT, normText } from "@/lib/master-data";
import { blankRows, currentMonthStr, fmtMonth } from "@/lib/format";
import { storageDelete, storageGetJSON, storageKeys, storageSetJSON } from "@/lib/storage";
import type {
  MutasiFilters,
  MutasiRecord,
  RekrutmenFilters,
  RekrutmenRecord,
  SiteData,
  SiteRow,
  SiteVersion,
  UploadHistoryEntry,
  UploadMeta,
  UploadResult,
} from "@/lib/types";

function randomId(prefix: string): string {
  return `${prefix}${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

async function loadSiteData(name: string): Promise<SiteData> {
  const raw = await storageGetJSON<Partial<SiteData> | null>(storageKeys.siteData(name), null);
  if (!raw) return { bulan: currentMonthStr(), rows: blankRows(MASTER_ROW_COUNT), updatedAt: null };
  let rows = raw.rows || blankRows(MASTER_ROW_COUNT);
  if (rows.length !== MASTER_ROW_COUNT) {
    const fixed = blankRows(MASTER_ROW_COUNT);
    for (let i = 0; i < Math.min(rows.length, MASTER_ROW_COUNT); i++) fixed[i] = rows[i];
    rows = fixed;
  }
  return { bulan: raw.bulan || currentMonthStr(), rows, updatedAt: raw.updatedAt ?? null };
}

async function saveSiteData(name: string, data: SiteData) {
  await storageSetJSON(storageKeys.siteData(name), data);
}

async function loadHistory(name: string): Promise<SiteVersion[]> {
  return storageGetJSON<SiteVersion[]>(storageKeys.siteHistory(name), []);
}

async function saveHistory(name: string, versions: SiteVersion[]) {
  await storageSetJSON(storageKeys.siteHistory(name), versions);
}

const emptyMutasiFilters: MutasiFilters = { nrp: "", nama: "", jabatan: "", siteAsal: "", siteTujuan: "" };
const emptyRekrutmenFilters: RekrutmenFilters = { nama: "", jabatan: "", siteTujuan: "" };

export function useMppStore() {
  const [ready, setReady] = useState(false);
  const [sitesList, setSitesList] = useState<string[]>([]);
  const [currentSite, setCurrentSite] = useState<string | null>(null);
  const [siteRows, setSiteRows] = useState<SiteRow[]>([]);
  const [siteBulan, setSiteBulan] = useState<string>("");
  const [dirty, setDirty] = useState(false);
  const [historyCache, setHistoryCache] = useState<SiteVersion[]>([]);
  const [lastUploadResult, setLastUploadResult] = useState<UploadResult | null>(null);

  const [mutasiRecords, setMutasiRecords] = useState<MutasiRecord[]>([]);
  const [mutasiMeta, setMutasiMeta] = useState<UploadMeta | null>(null);
  const [mutasiHistory, setMutasiHistory] = useState<UploadHistoryEntry<MutasiRecord>[]>([]);
  const [mutasiFilters, setMutasiFiltersState] = useState<MutasiFilters>(emptyMutasiFilters);

  const [rekrutmenRecords, setRekrutmenRecords] = useState<RekrutmenRecord[]>([]);
  const [rekrutmenMeta, setRekrutmenMeta] = useState<UploadMeta | null>(null);
  const [rekrutmenHistory, setRekrutmenHistory] = useState<UploadHistoryEntry<RekrutmenRecord>[]>([]);
  const [rekrutmenFilters, setRekrutmenFiltersState] = useState<RekrutmenFilters>(emptyRekrutmenFilters);

  const [allSitesCache, setAllSitesCache] = useState<Record<string, SiteData>>({});

  /* ---------------------------------------------------------------- boot */
  const boot = useCallback(async () => {
    const [sites, mutasi, rekrutmen, mHist, rHist] = await Promise.all([
      storageGetJSON<string[]>(storageKeys.sitesList(), []),
      storageGetJSON<{ records: MutasiRecord[]; meta: UploadMeta | null } | null>(storageKeys.mutasiList(), null),
      storageGetJSON<{ records: RekrutmenRecord[]; meta: UploadMeta | null } | null>(storageKeys.rekrutmenList(), null),
      storageGetJSON<UploadHistoryEntry<MutasiRecord>[]>(storageKeys.mutasiHistory(), []),
      storageGetJSON<UploadHistoryEntry<RekrutmenRecord>[]>(storageKeys.rekrutmenHistory(), []),
    ]);
    setSitesList(sites);
    setMutasiRecords(mutasi?.records || []);
    setMutasiMeta(mutasi?.meta || null);
    setRekrutmenRecords(rekrutmen?.records || []);
    setRekrutmenMeta(rekrutmen?.meta || null);
    setMutasiHistory(mHist);
    setRekrutmenHistory(rHist);

    if (sites.length) {
      const data = await loadSiteData(sites[0]);
      setCurrentSite(sites[0]);
      setSiteRows(data.rows);
      setSiteBulan(data.bulan);
      setHistoryCache(await loadHistory(sites[0]));
    }
    setReady(true);
  }, []);

  /* ------------------------------------------------------------ site nav */
  const selectSite = useCallback(async (name: string) => {
    const data = await loadSiteData(name);
    setCurrentSite(name);
    setSiteRows(data.rows);
    setSiteBulan(data.bulan);
    setDirty(false);
    setLastUploadResult(null);
    setHistoryCache(await loadHistory(name));
  }, []);

  const siteNameTaken = useCallback((name: string) => sitesList.some((s) => normText(s) === normText(name)), [sitesList]);

  const createSite = useCallback(
    async (name: string, bulan: string) => {
      const trimmed = name.trim();
      if (!trimmed || siteNameTaken(trimmed)) return false;
      const next = [...sitesList, trimmed];
      setSitesList(next);
      await storageSetJSON(storageKeys.sitesList(), next);
      const data: SiteData = { bulan: bulan || currentMonthStr(), rows: blankRows(MASTER_ROW_COUNT), updatedAt: new Date().toISOString() };
      await saveSiteData(trimmed, data);
      await selectSite(trimmed);
      return true;
    },
    [sitesList, siteNameTaken, selectSite]
  );

  const deleteSite = useCallback(async () => {
    if (!currentSite) return;
    await storageDelete(storageKeys.siteData(currentSite));
    await storageDelete(storageKeys.siteHistory(currentSite));
    const next = sitesList.filter((s) => s !== currentSite);
    setSitesList(next);
    await storageSetJSON(storageKeys.sitesList(), next);
    if (next.length) {
      await selectSite(next[0]);
    } else {
      setCurrentSite(null);
      setSiteRows([]);
      setSiteBulan("");
      setHistoryCache([]);
    }
  }, [currentSite, sitesList, selectSite]);

  const updateBulan = useCallback((bulan: string) => {
    setSiteBulan(bulan);
    setDirty(true);
  }, []);

  /* ------------------------------------------------------------- editing */
  const updateCell = useCallback((rowIndex: number, field: "plan" | "aktual", value: number) => {
    setSiteRows((prev) => {
      const next = prev.slice();
      next[rowIndex] = { ...next[rowIndex], [field]: value };
      return next;
    });
    setDirty(true);
  }, []);

  /** Applies a pasted rectangular block starting at (startRow, startCol). col 0 = Plan, 1 = Aktual. */
  const pasteBlock = useCallback((startRow: number, startCol: number, text: string) => {
    let lines = text.replace(/\r/g, "").split("\n");
    if (lines.length && lines[lines.length - 1] === "") lines.pop();
    setSiteRows((prev) => {
      const next = prev.slice();
      lines.forEach((line, rOff) => {
        const cells = line.split("\t");
        cells.forEach((cellStr, cOff) => {
          const targetRow = startRow + rOff;
          const targetCol = startCol + cOff;
          if (targetRow >= MASTER_ROW_COUNT || targetCol > 1) return;
          const val = parseFloat(cellStr.replace(/[^\d.-]/g, "")) || 0;
          const field = targetCol === 0 ? "plan" : "aktual";
          next[targetRow] = { ...next[targetRow], [field]: val };
        });
      });
      return next;
    });
    setDirty(true);
  }, []);

  const applyRowsWholesale = useCallback((rows: SiteRow[], uploadResult: UploadResult | null) => {
    setSiteRows(rows);
    setDirty(true);
    setLastUploadResult(uploadResult);
  }, []);

  /* ---------------------------------------------------------------- save */
  const save = useCallback(
    async (asNewVersion: boolean) => {
      if (!currentSite) return;
      const now = new Date().toISOString();
      const data: SiteData = { bulan: siteBulan, rows: siteRows, updatedAt: now };
      await saveSiteData(currentSite, data);
      if (asNewVersion) {
        const snapshot: SiteVersion = {
          id: randomId("v"),
          label: fmtMonth(siteBulan),
          bulan: siteBulan,
          savedAt: now,
          rows: JSON.parse(JSON.stringify(siteRows)),
        };
        const nextHistory = [snapshot, ...historyCache];
        setHistoryCache(nextHistory);
        await saveHistory(currentSite, nextHistory);
      }
      setDirty(false);
    },
    [currentSite, siteBulan, siteRows, historyCache]
  );

  const restoreVersion = useCallback((version: SiteVersion) => {
    setSiteRows(JSON.parse(JSON.stringify(version.rows)));
    setSiteBulan(version.bulan);
    setDirty(true);
  }, []);

  const removeVersion = useCallback(
    async (id: string) => {
      if (!currentSite) return;
      const next = historyCache.filter((v) => v.id !== id);
      setHistoryCache(next);
      await saveHistory(currentSite, next);
    },
    [currentSite, historyCache]
  );

  /* ------------------------------------------------------- cross-site data */
  const loadAllSitesData = useCallback(async () => {
    const entries = await Promise.all(
      sitesList
        .filter((s) => s !== currentSite)
        .map(async (s) => [s, await loadSiteData(s)] as const)
    );
    setAllSitesCache((prev) => {
      const next = { ...prev };
      entries.forEach(([s, data]) => {
        next[s] = data;
      });
      return next;
    });
  }, [sitesList, currentSite]);

  const refreshAllSitesCache = useCallback(() => setAllSitesCache({}), []);

  const getSiteRowsFor = useCallback(
    (site: string): SiteRow[] => {
      if (site === currentSite) return siteRows;
      if (allSitesCache[site]) return allSitesCache[site].rows;
      return blankRows(MASTER_ROW_COUNT);
    },
    [currentSite, siteRows, allSitesCache]
  );

  const getSiteBulanFor = useCallback(
    (site: string): string => {
      if (site === currentSite) return siteBulan;
      if (allSitesCache[site]) return allSitesCache[site].bulan;
      return "";
    },
    [currentSite, siteBulan, allSitesCache]
  );

  /* ------------------------------------------------------------- bulk import */
  const importOrUpdateSiteMonth = useCallback(
    async (siteName: string, bulan: string, rowsArray: SiteRow[]) => {
      let list = sitesList;
      if (!list.some((s) => normText(s) === normText(siteName))) {
        list = [...list, siteName];
        setSitesList(list);
        await storageSetJSON(storageKeys.sitesList(), list);
      }
      const canonical = list.find((s) => normText(s) === normText(siteName)) || siteName;
      let hist = await loadHistory(canonical);
      hist = hist.filter((v) => v.bulan !== bulan);
      const now = new Date().toISOString();
      const snapshot: SiteVersion = {
        id: randomId("v"),
        label: fmtMonth(bulan),
        bulan,
        savedAt: now,
        rows: JSON.parse(JSON.stringify(rowsArray)),
      };
      hist = [snapshot, ...hist];
      await saveHistory(canonical, hist);
      await saveSiteData(canonical, { bulan, rows: rowsArray, updatedAt: now });
      if (canonical === currentSite) {
        setSiteRows(rowsArray);
        setSiteBulan(bulan);
        setHistoryCache(hist);
        setDirty(false);
      }
      return canonical;
    },
    [sitesList, currentSite]
  );

  /* ------------------------------------------------------------------ mutasi */
  const archiveMutasiIfAny = useCallback(async () => {
    if (!mutasiRecords.length) return mutasiHistory;
    const entry: UploadHistoryEntry<MutasiRecord> = {
      id: randomId("mh"),
      fileName: mutasiMeta?.fileName || "(tidak diketahui)",
      uploadedAt: mutasiMeta?.uploadedAt || new Date().toISOString(),
      count: mutasiRecords.length,
      records: JSON.parse(JSON.stringify(mutasiRecords)),
    };
    const next = [entry, ...mutasiHistory];
    setMutasiHistory(next);
    await storageSetJSON(storageKeys.mutasiHistory(), next);
    return next;
  }, [mutasiRecords, mutasiMeta, mutasiHistory]);

  const applyMutasiUpload = useCallback(
    async (records: MutasiRecord[], fileName: string) => {
      await archiveMutasiIfAny();
      const meta: UploadMeta = { fileName, uploadedAt: new Date().toISOString(), count: records.length };
      setMutasiRecords(records);
      setMutasiMeta(meta);
      setMutasiFiltersState(emptyMutasiFilters);
      await storageSetJSON(storageKeys.mutasiList(), { records, meta });
    },
    [archiveMutasiIfAny]
  );

  const clearMutasi = useCallback(async () => {
    await archiveMutasiIfAny();
    setMutasiRecords([]);
    setMutasiMeta(null);
    setMutasiFiltersState(emptyMutasiFilters);
    await storageDelete(storageKeys.mutasiList());
  }, [archiveMutasiIfAny]);

  const restoreMutasiHistory = useCallback(
    async (id: string) => {
      const entry = mutasiHistory.find((v) => v.id === id);
      if (!entry) return;
      const archived = await archiveMutasiIfAny();
      const nextHistory = archived.filter((v) => v.id !== id);
      setMutasiHistory(nextHistory);
      await storageSetJSON(storageKeys.mutasiHistory(), nextHistory);
      const records = JSON.parse(JSON.stringify(entry.records));
      const meta: UploadMeta = { fileName: entry.fileName, uploadedAt: entry.uploadedAt, count: entry.count };
      setMutasiRecords(records);
      setMutasiMeta(meta);
      setMutasiFiltersState(emptyMutasiFilters);
      await storageSetJSON(storageKeys.mutasiList(), { records, meta });
    },
    [mutasiHistory, archiveMutasiIfAny]
  );

  const removeMutasiHistory = useCallback(
    async (id: string) => {
      const next = mutasiHistory.filter((v) => v.id !== id);
      setMutasiHistory(next);
      await storageSetJSON(storageKeys.mutasiHistory(), next);
    },
    [mutasiHistory]
  );

  const setMutasiFilters = useCallback((patch: Partial<MutasiFilters>) => {
    setMutasiFiltersState((prev) => ({ ...prev, ...patch }));
  }, []);
  const resetMutasiFilters = useCallback(() => setMutasiFiltersState(emptyMutasiFilters), []);

  /* --------------------------------------------------------------- rekrutmen */
  const archiveRekrutmenIfAny = useCallback(async () => {
    if (!rekrutmenRecords.length) return rekrutmenHistory;
    const entry: UploadHistoryEntry<RekrutmenRecord> = {
      id: randomId("rh"),
      fileName: rekrutmenMeta?.fileName || "(tidak diketahui)",
      uploadedAt: rekrutmenMeta?.uploadedAt || new Date().toISOString(),
      count: rekrutmenRecords.length,
      records: JSON.parse(JSON.stringify(rekrutmenRecords)),
    };
    const next = [entry, ...rekrutmenHistory];
    setRekrutmenHistory(next);
    await storageSetJSON(storageKeys.rekrutmenHistory(), next);
    return next;
  }, [rekrutmenRecords, rekrutmenMeta, rekrutmenHistory]);

  const applyRekrutmenUpload = useCallback(
    async (records: RekrutmenRecord[], fileName: string) => {
      await archiveRekrutmenIfAny();
      const meta: UploadMeta = { fileName, uploadedAt: new Date().toISOString(), count: records.length };
      setRekrutmenRecords(records);
      setRekrutmenMeta(meta);
      setRekrutmenFiltersState(emptyRekrutmenFilters);
      await storageSetJSON(storageKeys.rekrutmenList(), { records, meta });
    },
    [archiveRekrutmenIfAny]
  );

  const clearRekrutmen = useCallback(async () => {
    await archiveRekrutmenIfAny();
    setRekrutmenRecords([]);
    setRekrutmenMeta(null);
    setRekrutmenFiltersState(emptyRekrutmenFilters);
    await storageDelete(storageKeys.rekrutmenList());
  }, [archiveRekrutmenIfAny]);

  const restoreRekrutmenHistory = useCallback(
    async (id: string) => {
      const entry = rekrutmenHistory.find((v) => v.id === id);
      if (!entry) return;
      const archived = await archiveRekrutmenIfAny();
      const nextHistory = archived.filter((v) => v.id !== id);
      setRekrutmenHistory(nextHistory);
      await storageSetJSON(storageKeys.rekrutmenHistory(), nextHistory);
      const records = JSON.parse(JSON.stringify(entry.records));
      const meta: UploadMeta = { fileName: entry.fileName, uploadedAt: entry.uploadedAt, count: entry.count };
      setRekrutmenRecords(records);
      setRekrutmenMeta(meta);
      setRekrutmenFiltersState(emptyRekrutmenFilters);
      await storageSetJSON(storageKeys.rekrutmenList(), { records, meta });
    },
    [rekrutmenHistory, archiveRekrutmenIfAny]
  );

  const removeRekrutmenHistory = useCallback(
    async (id: string) => {
      const next = rekrutmenHistory.filter((v) => v.id !== id);
      setRekrutmenHistory(next);
      await storageSetJSON(storageKeys.rekrutmenHistory(), next);
    },
    [rekrutmenHistory]
  );

  const setRekrutmenFilters = useCallback((patch: Partial<RekrutmenFilters>) => {
    setRekrutmenFiltersState((prev) => ({ ...prev, ...patch }));
  }, []);
  const resetRekrutmenFilters = useCallback(() => setRekrutmenFiltersState(emptyRekrutmenFilters), []);

  return useMemo(
    () => ({
      ready,
      boot,
      sitesList,
      currentSite,
      siteRows,
      siteBulan,
      dirty,
      historyCache,
      lastUploadResult,
      setLastUploadResult,
      selectSite,
      createSite,
      deleteSite,
      updateBulan,
      updateCell,
      pasteBlock,
      applyRowsWholesale,
      save,
      restoreVersion,
      removeVersion,
      loadAllSitesData,
      refreshAllSitesCache,
      getSiteRowsFor,
      getSiteBulanFor,
      importOrUpdateSiteMonth,
      siteNameTaken,

      mutasiRecords,
      mutasiMeta,
      mutasiHistory,
      mutasiFilters,
      applyMutasiUpload,
      clearMutasi,
      restoreMutasiHistory,
      removeMutasiHistory,
      setMutasiFilters,
      resetMutasiFilters,

      rekrutmenRecords,
      rekrutmenMeta,
      rekrutmenHistory,
      rekrutmenFilters,
      applyRekrutmenUpload,
      clearRekrutmen,
      restoreRekrutmenHistory,
      removeRekrutmenHistory,
      setRekrutmenFilters,
      resetRekrutmenFilters,
    }),
    [
      ready,
      boot,
      sitesList,
      currentSite,
      siteRows,
      siteBulan,
      dirty,
      historyCache,
      lastUploadResult,
      selectSite,
      createSite,
      deleteSite,
      updateBulan,
      updateCell,
      pasteBlock,
      applyRowsWholesale,
      save,
      restoreVersion,
      removeVersion,
      loadAllSitesData,
      refreshAllSitesCache,
      getSiteRowsFor,
      getSiteBulanFor,
      importOrUpdateSiteMonth,
      siteNameTaken,
      mutasiRecords,
      mutasiMeta,
      mutasiHistory,
      mutasiFilters,
      applyMutasiUpload,
      clearMutasi,
      restoreMutasiHistory,
      removeMutasiHistory,
      setMutasiFilters,
      resetMutasiFilters,
      rekrutmenRecords,
      rekrutmenMeta,
      rekrutmenHistory,
      rekrutmenFilters,
      applyRekrutmenUpload,
      clearRekrutmen,
      restoreRekrutmenHistory,
      removeRekrutmenHistory,
      setRekrutmenFilters,
      resetRekrutmenFilters,
    ]
  );
}

export type MppStore = ReturnType<typeof useMppStore>;
