"use client";

import { useEffect, useRef, useState } from "react";
import { useMppStore } from "@/hooks/useMppStore";
import { useDialog, Modal } from "@/components/ui/Dialog";
import { ProgressOverlay } from "@/components/ui/ProgressOverlay";
import { TopBar } from "@/components/TopBar";
import { InputTab } from "@/components/InputTab";
import { DashboardTab } from "@/components/DashboardTab";
import { AllSitesTab } from "@/components/AllSitesTab";
import { MutasiTab } from "@/components/MutasiTab";
import { RekrutmenTab } from "@/components/RekrutmenTab";
import { ReportTab } from "@/components/ReportTab";
import { HistoryTab } from "@/components/HistoryTab";
import { downloadMultiSiteTemplate, processBulkImport, readBulkImportFile } from "@/lib/excel";
import { currentMonthStr } from "@/lib/format";
import type { TabKey } from "@/lib/types";

const TABS: { key: TabKey; label: string }[] = [
  { key: "input", label: "Input Data" },
  { key: "dashboard", label: "Dashboard" },
  { key: "all-sites", label: "Dashboard Semua Site" },
  { key: "mutasi", label: "Mutasi Pemenuhan" },
  { key: "rekrutmen", label: "Pemenuhan Rekrutmen" },
  { key: "report", label: "Laporan Deviasi" },
  { key: "history", label: "Riwayat Versi" },
];

export default function Home() {
  const store = useMppStore();
  const dialog = useDialog();
  const [activeTab, setActiveTab] = useState<TabKey>("input");
  const [firstSiteName, setFirstSiteName] = useState("");

  const bulkFileInputRef = useRef<HTMLInputElement>(null);
  const pendingBulanRef = useRef<string | null>(null);
  const [progress, setProgress] = useState<{ visible: boolean; pct: number; title: string; sub?: string }>({
    visible: false,
    pct: 0,
    title: "",
  });

  useEffect(() => {
    store.boot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleFirstSiteCreate() {
    const val = firstSiteName.trim();
    if (!val) return;
    if (store.siteNameTaken(val)) {
      await dialog.alertDialog("Nama Sudah Dipakai", `Site dengan nama "${val}" sudah ada.`);
      return;
    }
    await store.createSite(val, currentMonthStr());
    setFirstSiteName("");
  }

  async function handleBulkImportClick() {
    const result = await dialog.openModal({
      title: "Import MPP Banyak Site dari Excel",
      message:
        'Pilih <b>Bulan Berjalan</b> yang berlaku untuk seluruh data di file ini. Nama site diambil otomatis dari judul kolom pada baris pertama tiap blok Plan/Aktual/Deviasi — pastikan sudah diganti dari "ISI NAMA SITE".',
      showMonth: true,
      monthValue: store.siteBulan || currentMonthStr(),
      confirmText: "Pilih File Excel →",
      danger: false,
    });
    if (!result) return;
    pendingBulanRef.current = result.month || currentMonthStr();
    bulkFileInputRef.current?.click();
  }

  async function handleBulkFile(file: File) {
    const bulan = pendingBulanRef.current || currentMonthStr();
    setProgress({ visible: true, pct: 0, title: "Membaca file Excel...", sub: `File: ${file.name}` });
    await new Promise((r) => setTimeout(r, 30));
    try {
      const aoa = await readBulkImportFile(file);
      setProgress({ visible: true, pct: 10, title: "Mencocokkan data...", sub: `Mencocokkan ${aoa.length - 2} baris Departemen & Jabatan...` });
      await new Promise((r) => setTimeout(r, 30));
      const outcome = processBulkImport(aoa, bulan, file.name);
      if (!outcome.ok || !outcome.siteResults) {
        setProgress({ visible: false, pct: 0, title: "" });
        await dialog.alertDialog(outcome.ok ? "Belum Ada Site Diisi" : "Format Tidak Dikenali", outcome.message || "Terjadi kesalahan.");
        return;
      }

      const total = outcome.siteResults.length;
      for (let i = 0; i < total; i++) {
        const s = outcome.siteResults[i];
        setProgress({
          visible: true,
          pct: 10 + Math.round(((i + 1) / total) * 85),
          title: "Menyimpan data site...",
          sub: `${s.siteName} (${i + 1} dari ${total})`,
        });
        await store.importOrUpdateSiteMonth(s.siteName, bulan, s.rows);
      }

      setProgress({ visible: true, pct: 100, title: "Import Selesai", sub: "" });
      await new Promise((r) => setTimeout(r, 200));
      setProgress({ visible: false, pct: 0, title: "" });

      const listHtml = outcome.siteResults.map((s) => `<li><b>${s.siteName}</b></li>`).join("");
      const skipNote = outcome.skippedBlank?.length
        ? `<div style="margin-top:8px;">${outcome.skippedBlank.length} blok kolom dilewati karena masih "ISI NAMA SITE" / kosong.</div>`
        : "";
      const unmatchedNote = outcome.totalUnmatchedRows
        ? `<div style="margin-top:6px;">${outcome.totalUnmatchedRows} baris Departemen/Jabatan pada file tidak dikenali dan dilewati.</div>`
        : "";
      await dialog.alertDialog(
        "Import Selesai — 100%",
        `Berhasil mengimpor/memperbarui <b>${outcome.siteResults.length} site</b> dari file "${file.name}":
         <ul style="margin:8px 0 0;padding-left:18px;">${listHtml}</ul>
         <div style="margin-top:10px;"><b>${outcome.matchedCount} baris Departemen/Jabatan</b> berhasil dicocokkan dan diterapkan ke setiap site di atas.</div>
         <div style="margin-top:8px;">Versi riwayat untuk bulan yang sama (bila sudah ada sebelumnya) sudah digantikan dengan data baru ini.</div>
         ${skipNote}${unmatchedNote}`
      );
    } catch (err) {
      console.error(err);
      setProgress({ visible: false, pct: 0, title: "" });
      await dialog.alertDialog(
        "Gagal Membaca File",
        "Pastikan file berupa Excel (.xlsx/.xls) dengan format banyak site (blok Plan/Aktual/Deviasi berulang per site)."
      );
    }
  }

  return (
    <div className="mx-auto max-w-[1280px] flex-1 px-5 pb-16 pt-5">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-faint)]">Workforce Planning</div>
          <div className="text-[22px] font-extrabold tracking-tight text-[var(--ink)]">
            Man Power Planning<span className="text-[var(--accent)]">.</span>
          </div>
        </div>
        <TopBar store={store} dialog={dialog} onBulkImportClick={handleBulkImportClick} onDownloadMultiTemplate={() => downloadMultiSiteTemplate()} />
      </div>

      <input
        ref={bulkFileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleBulkFile(f);
          e.target.value = "";
        }}
      />

      {!store.ready ? (
        <div className="mt-10 text-center text-[13px] text-[var(--ink-faint)]">Memuat…</div>
      ) : !store.currentSite ? (
        <div className="mt-10 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-8 text-center">
          <h3 className="text-[16px] font-bold">Belum ada Site / Man Power Planning</h3>
          <p className="mt-1 text-[13px] text-[var(--ink-soft)]">
            Buat site pertama untuk mulai mengisi Plan, Aktual, dan Deviasi tiap Departemen &amp; Jabatan.
          </p>
          <div className="mx-auto mt-4 flex max-w-sm gap-2">
            <input
              type="text"
              value={firstSiteName}
              onChange={(e) => setFirstSiteName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleFirstSiteCreate()}
              placeholder="Nama site, contoh: Site Kalimantan"
              className="flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[13.5px] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]"
            />
            <button className="btn-primary" onClick={handleFirstSiteCreate}>
              Buat Site
            </button>
          </div>
          <p className="mt-3 text-[12.5px] text-[var(--ink-faint)]">
            Punya banyak site sekaligus? Pakai tombol <b className="text-[var(--ink)]">📥 Import Banyak Site (Excel)</b> di kanan atas.
          </p>
        </div>
      ) : (
        <div>
          <div className="no-print flex flex-wrap gap-1 border-b border-[var(--border)]">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                className={`rounded-t-lg px-3.5 py-2 text-[13px] font-semibold transition-colors ${
                  activeTab === t.key
                    ? "border-b-2 border-[var(--accent)] text-[var(--accent)]"
                    : "text-[var(--ink-soft)] hover:text-[var(--ink)]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="pt-4">
            {activeTab === "input" && <InputTab store={store} dialog={dialog} />}
            {activeTab === "dashboard" && <DashboardTab store={store} />}
            {activeTab === "all-sites" && (
              <AllSitesTab
                store={store}
                onGotoSiteDashboard={async (site) => {
                  if (site !== store.currentSite) await store.selectSite(site);
                  setActiveTab("dashboard");
                }}
              />
            )}
            {activeTab === "mutasi" && <MutasiTab store={store} dialog={dialog} />}
            {activeTab === "rekrutmen" && <RekrutmenTab store={store} dialog={dialog} />}
            {activeTab === "report" && <ReportTab store={store} />}
            {activeTab === "history" && <HistoryTab store={store} dialog={dialog} onRestored={() => setActiveTab("input")} />}
          </div>
        </div>
      )}

      <Modal {...dialog.modalProps} />
      <ProgressOverlay {...progress} />
    </div>
  );
}
