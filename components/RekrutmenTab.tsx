"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { computeCombinedNeeds } from "@/lib/aggregates";
import { fmtNum } from "@/lib/format";
import { readRekrutmenFile } from "@/lib/excel";
import { Card, CountPill, EmptyState, SectionBlock } from "./ui/shared";
import { UploadHistorySection } from "./ui/UploadHistorySection";
import { FilterSelect, FilterText } from "./MutasiTab";
import type { MppStore } from "@/hooks/useMppStore";
import type { useDialog } from "./ui/Dialog";

function normText(s: string) {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

export function RekrutmenTab({ store, dialog }: { store: MppStore; dialog: ReturnType<typeof useDialog> }) {
  const [loading, setLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    store.loadAllSitesData().then(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.sitesList, store.currentSite]);

  const { mutasiRecords, rekrutmenRecords, rekrutmenMeta, rekrutmenHistory, rekrutmenFilters } = store;

  const combined = useMemo(
    () => computeCombinedNeeds(store.sitesList, store.getSiteRowsFor, mutasiRecords, rekrutmenRecords),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store.sitesList, store.currentSite, mutasiRecords, rekrutmenRecords, loading]
  );

  async function onUpload(file: File) {
    const outcome = await readRekrutmenFile(file);
    if ("error" in outcome) {
      await dialog.alertDialog("Gagal Membaca File", outcome.error);
      return;
    }
    await store.applyRekrutmenUpload(outcome.records, outcome.fileName);
  }

  if (loading) {
    return <div className="rounded-lg border border-dashed border-[var(--border-strong)] p-6 text-center text-[13px] text-[var(--ink-faint)]">Memuat data seluruh site…</div>;
  }

  const totalKebutuhan = combined.reduce((a, r) => a + r.kebutuhan, 0);
  const totalMutasi = combined.reduce((a, r) => a + r.mutasiMasuk, 0);
  const totalRekrutmen = combined.reduce((a, r) => a + r.rekrutmenMasuk, 0);
  const totalSisa = combined.reduce((a, r) => a + r.sisa, 0);
  const sitesStillNeed = new Set(combined.filter((r) => r.sisa > 0).map((r) => r.site)).size;

  const jabatanFilterOptions = Array.from(new Set(combined.map((r) => r.jabatan))).sort((a, b) => a.localeCompare(b));
  const filteredCombined = combined
    .filter((r) => {
      if (rekrutmenFilters.siteTujuan && normText(r.site) !== normText(rekrutmenFilters.siteTujuan)) return false;
      if (rekrutmenFilters.jabatan && normText(r.jabatan) !== normText(rekrutmenFilters.jabatan)) return false;
      return true;
    })
    .sort((a, b) => b.sisa - a.sisa || b.kebutuhan - a.kebutuhan);

  const uniqueValues = (field: keyof (typeof rekrutmenRecords)[number]) =>
    Array.from(new Set(rekrutmenRecords.map((r) => (r[field] as string).trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b));

  const filteredRecords = rekrutmenRecords.filter((r) => {
    if (rekrutmenFilters.nama && !normText(r.nama).includes(normText(rekrutmenFilters.nama))) return false;
    if (rekrutmenFilters.jabatan && normText(r.jabatan) !== normText(rekrutmenFilters.jabatan)) return false;
    if (rekrutmenFilters.siteTujuan && normText(r.siteTujuan) !== normText(rekrutmenFilters.siteTujuan)) return false;
    return true;
  });

  const hasAnyData = mutasiRecords.length > 0 || rekrutmenRecords.length > 0;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[14px] font-bold">Pemenuhan Rekrutmen</div>
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={() => fileInputRef.current?.click()}>
            ⬆️ Upload Data Rekrutmen
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onUpload(f);
              e.target.value = "";
            }}
          />
          {rekrutmenRecords.length > 0 && (
            <button
              className="btn-ghost text-[var(--minus)] border-[var(--minus-border)]"
              onClick={async () => {
                const ok = await dialog.confirm(
                  "Hapus Data Rekrutmen",
                  "Hapus seluruh data rekrutmen yang sudah diupload? Data akan diarsipkan ke Riwayat Upload dulu (masih bisa dipulihkan). Data Plan/Aktual/Deviasi dan data Mutasi tidak akan terpengaruh.",
                  "Ya, Hapus",
                  "Batal"
                );
                if (ok) await store.clearRekrutmen();
              }}
            >
              Hapus Data Rekrutmen
            </button>
          )}
        </div>
      </div>
      <div className="mt-2 text-[12px] text-[var(--ink-faint)]">
        Format kolom file: <b className="text-[var(--ink)]">Nama Lengkap, Jabatan, Site Tujuan, Proses Akhir</b>. Upload akan menggantikan
        seluruh data rekrutmen sebelumnya. Data ini berlaku lintas semua site.
      </div>
      {rekrutmenMeta && (
        <div className="mt-2 text-[12px] text-[var(--ink-faint)]">
          Terakhir diupload: &quot;{rekrutmenMeta.fileName}&quot; — {new Date(rekrutmenMeta.uploadedAt).toLocaleString("id-ID")} ({rekrutmenMeta.count} baris)
        </div>
      )}

      {!hasAnyData && !rekrutmenHistory.length && (
        <div className="mt-4">
          <EmptyState>
            Belum ada data mutasi maupun rekrutmen. Upload data rekrutmen di sini (dan/atau data mutasi di tab Mutasi Pemenuhan) untuk melihat
            berapa banyak yang masih benar-benar perlu direkrut.
          </EmptyState>
        </div>
      )}

      {hasAnyData && (
        <>
          <SectionBlock title="Resume Akhir: Kebutuhan − Mutasi − Rekrutmen (Semua Site)">
            <div className="mb-3 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
              <Card label="Total Kebutuhan (Deviasi Minus)" value={fmtNum(totalKebutuhan)} sub="seluruh site" tone="minus" />
              <Card label="Terpenuhi via Mutasi" value={fmtNum(totalMutasi)} />
              <Card label="Terpenuhi via Rekrutmen" value={fmtNum(totalRekrutmen)} />
              <Card label="Sisa Benar-benar Perlu Direkrut" value={fmtNum(totalSisa)} sub="setelah mutasi & rekrutmen berjalan" tone="minus" />
              <Card label="Site Masih Butuh Rekrutmen" value={String(sitesStillNeed)} sub={`dari ${store.sitesList.length} site terdaftar`} />
            </div>
            <div className="mb-3 flex flex-wrap items-end gap-2">
              <FilterSelect label="Site Tujuan" value={rekrutmenFilters.siteTujuan} onChange={(v) => store.setRekrutmenFilters({ siteTujuan: v })} options={store.sitesList} allLabel="Semua Site" />
              <FilterSelect label="Jabatan" value={rekrutmenFilters.jabatan} onChange={(v) => store.setRekrutmenFilters({ jabatan: v })} options={jabatanFilterOptions} allLabel="Semua Jabatan" />
              <button className="btn-ghost" onClick={() => store.setRekrutmenFilters({ siteTujuan: "", jabatan: "" })}>
                Reset Filter
              </button>
            </div>
            <div className="overflow-auto">
              <table className="w-full border-collapse text-[12.5px]">
                <thead>
                  <tr className="text-left text-[var(--ink-soft)]">
                    <th className="border-b border-[var(--border)] py-1.5 pr-2">Site</th>
                    <th className="border-b border-[var(--border)] py-1.5 pr-2">Jabatan</th>
                    <th className="border-b border-[var(--border)] py-1.5 pr-2 text-right">Kebutuhan</th>
                    <th className="border-b border-[var(--border)] py-1.5 pr-2 text-right">Mutasi</th>
                    <th className="border-b border-[var(--border)] py-1.5 pr-2 text-right">Rekrutmen</th>
                    <th className="border-b border-[var(--border)] py-1.5 pr-2 text-right">Total Terpenuhi</th>
                    <th className="border-b border-[var(--border)] py-1.5 pr-2 text-right">Sisa Perlu Direkrut</th>
                    <th className="border-b border-[var(--border)] py-1.5">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCombined.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-4 text-center text-[var(--ink-faint)]">
                        Tidak ada data untuk kombinasi filter ini.
                      </td>
                    </tr>
                  )}
                  {filteredCombined.map((r, i) => {
                    let statusLabel: string, statusColor: string;
                    if (r.kebutuhan === 0) {
                      statusLabel = "Tanpa Kebutuhan";
                      statusColor = "var(--ink-faint)";
                    } else if (r.sisa <= 0) {
                      statusLabel = "Terpenuhi";
                      statusColor = "var(--zero)";
                    } else {
                      statusLabel = r.totalTerpenuhi > 0 ? "Sebagian, Masih Kurang" : "Perlu Direkrut";
                      statusColor = "var(--minus)";
                    }
                    return (
                      <tr key={i}>
                        <td className="py-1.5 pr-2 font-semibold">{r.site}</td>
                        <td className="py-1.5 pr-2">{r.jabatan}</td>
                        <td className="num py-1.5 pr-2 text-right">{fmtNum(r.kebutuhan)}</td>
                        <td className="num py-1.5 pr-2 text-right">{fmtNum(r.mutasiMasuk)}</td>
                        <td className="num py-1.5 pr-2 text-right">{fmtNum(r.rekrutmenMasuk)}</td>
                        <td className="num py-1.5 pr-2 text-right font-semibold">{fmtNum(r.totalTerpenuhi)}</td>
                        <td className={`num py-1.5 pr-2 text-right font-bold ${r.sisa > 0 ? "text-[var(--minus)]" : "text-[var(--zero)]"}`}>{fmtNum(r.sisa)}</td>
                        <td className="py-1.5 font-bold" style={{ color: statusColor }}>
                          {statusLabel}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="mt-2 text-[12px] text-[var(--ink-faint)]">
              Angka akhir: kekurangan tiap Site + Jabatan setelah dikurangi orang yang sudah <b className="text-[var(--ink)]">mutasi masuk</b>{" "}
              maupun sudah dalam proses <b className="text-[var(--ink)]">rekrutmen</b>.
            </div>
          </SectionBlock>

          <SectionBlock
            title="Data Rekrutmen Karyawan (Detail)"
            actions={
              <CountPill>
                {filteredRecords.length} dari {rekrutmenRecords.length} baris
              </CountPill>
            }
          >
            <div className="mb-3 flex flex-wrap items-end gap-2">
              <FilterText label="Nama Lengkap" value={rekrutmenFilters.nama} onChange={(v) => store.setRekrutmenFilters({ nama: v })} placeholder="Cari nama..." />
              <FilterSelect label="Jabatan" value={rekrutmenFilters.jabatan} onChange={(v) => store.setRekrutmenFilters({ jabatan: v })} options={uniqueValues("jabatan")} allLabel="Semua Jabatan" />
              <FilterSelect label="Site Tujuan" value={rekrutmenFilters.siteTujuan} onChange={(v) => store.setRekrutmenFilters({ siteTujuan: v })} options={uniqueValues("siteTujuan")} allLabel="Semua" />
              <button className="btn-ghost" onClick={() => store.resetRekrutmenFilters()}>
                Reset Filter
              </button>
            </div>
            <div className="overflow-auto">
              <table className="w-full border-collapse text-[12.5px]">
                <thead>
                  <tr className="text-left text-[var(--ink-soft)]">
                    <th className="border-b border-[var(--border)] py-1.5 pr-2">Nama Lengkap</th>
                    <th className="border-b border-[var(--border)] py-1.5 pr-2">Jabatan</th>
                    <th className="border-b border-[var(--border)] py-1.5 pr-2">Site Tujuan</th>
                    <th className="border-b border-[var(--border)] py-1.5">Catatan (Proses Akhir)</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-4 text-center text-[var(--ink-faint)]">
                        Tidak ada baris yang cocok dengan filter.
                      </td>
                    </tr>
                  )}
                  {filteredRecords.map((r, i) => (
                    <tr key={i}>
                      <td className="py-1.5 pr-2">{r.nama || "-"}</td>
                      <td className="py-1.5 pr-2">{r.jabatan || "-"}</td>
                      <td className="py-1.5 pr-2">{r.siteTujuan || "-"}</td>
                      <td className="py-1.5 text-[var(--ink-soft)]">{r.catatan || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionBlock>
        </>
      )}

      <UploadHistorySection
        history={rekrutmenHistory}
        label="Rekrutmen"
        dialog={dialog}
        onRestore={(id) => store.restoreRekrutmenHistory(id)}
        onRemove={(id) => store.removeRekrutmenHistory(id)}
      />
    </div>
  );
}
