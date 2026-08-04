"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { computeGlobalRecruitmentNeeds } from "@/lib/aggregates";
import { fmtNum } from "@/lib/format";
import { readMutasiFile } from "@/lib/excel";
import { Card, CountPill, EmptyState, SectionBlock } from "./ui/shared";
import { UploadHistorySection } from "./ui/UploadHistorySection";
import type { MppStore } from "@/hooks/useMppStore";
import type { useDialog } from "./ui/Dialog";

function normText(s: string) {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

export function MutasiTab({ store, dialog }: { store: MppStore; dialog: ReturnType<typeof useDialog> }) {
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

  const { mutasiRecords, mutasiMeta, mutasiHistory, mutasiFilters } = store;

  const globalNeeds = useMemo(
    () => computeGlobalRecruitmentNeeds(store.sitesList, store.getSiteRowsFor, mutasiRecords),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store.sitesList, store.currentSite, mutasiRecords, loading]
  );

  async function onUpload(file: File) {
    const outcome = await readMutasiFile(file);
    if ("error" in outcome) {
      await dialog.alertDialog("Gagal Membaca File", outcome.error);
      return;
    }
    await store.applyMutasiUpload(outcome.records, outcome.fileName);
  }

  if (loading) {
    return <div className="rounded-lg border border-dashed border-[var(--border-strong)] p-6 text-center text-[13px] text-[var(--ink-faint)]">Memuat data seluruh site…</div>;
  }

  const totalKebutuhan = globalNeeds.reduce((a, r) => a + r.kebutuhan, 0);
  const totalSisa = globalNeeds.reduce((a, r) => a + r.sisa, 0);
  const totalTerpenuhi = totalKebutuhan - totalSisa;
  const sitesWithNeed = new Set(globalNeeds.filter((r) => r.kebutuhan > 0).map((r) => r.site)).size;

  const jabatanFilterOptions = Array.from(new Set(globalNeeds.map((r) => r.jabatan))).sort((a, b) => a.localeCompare(b));
  const filteredNeeds = globalNeeds
    .filter((r) => {
      if (mutasiFilters.siteTujuan && normText(r.site) !== normText(mutasiFilters.siteTujuan)) return false;
      if (mutasiFilters.jabatan && normText(r.jabatan) !== normText(mutasiFilters.jabatan)) return false;
      return true;
    })
    .sort((a, b) => b.sisa - a.sisa || b.kebutuhan - a.kebutuhan);

  const uniqueValues = (field: keyof (typeof mutasiRecords)[number]) =>
    Array.from(new Set(mutasiRecords.map((r) => (r[field] as string).trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b));

  const filteredRecords = mutasiRecords.filter((r) => {
    if (mutasiFilters.nrp && !normText(r.nrp).includes(normText(mutasiFilters.nrp))) return false;
    if (mutasiFilters.nama && !normText(r.nama).includes(normText(mutasiFilters.nama))) return false;
    if (mutasiFilters.jabatan && normText(r.jabatan) !== normText(mutasiFilters.jabatan)) return false;
    if (mutasiFilters.siteAsal && normText(r.siteAsal) !== normText(mutasiFilters.siteAsal)) return false;
    if (mutasiFilters.siteTujuan && normText(r.siteTujuan) !== normText(mutasiFilters.siteTujuan)) return false;
    return true;
  });

  const hasMutasiData = mutasiRecords.length > 0;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[14px] font-bold">Mutasi Pemenuhan</div>
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={() => fileInputRef.current?.click()}>
            ⬆️ Upload Data Mutasi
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
          {mutasiRecords.length > 0 && (
            <button
              className="btn-ghost text-[var(--minus)] border-[var(--minus-border)]"
              onClick={async () => {
                const ok = await dialog.confirm(
                  "Hapus Data Mutasi",
                  "Hapus seluruh data mutasi yang sudah diupload? Data akan diarsipkan ke Riwayat Upload dulu (masih bisa dipulihkan). Data Plan/Aktual/Deviasi tidak akan terpengaruh.",
                  "Ya, Hapus",
                  "Batal"
                );
                if (ok) await store.clearMutasi();
              }}
            >
              Hapus Data Mutasi
            </button>
          )}
        </div>
      </div>
      <div className="mt-2 text-[12px] text-[var(--ink-faint)]">
        Format kolom file: <b className="text-[var(--ink)]">NRP, Nama, Jabatan, Site Asal, Site Tujuan, Progres Akhir</b>. Upload akan
        menggantikan seluruh data mutasi sebelumnya. Data ini berlaku lintas semua site.
      </div>
      {mutasiMeta && (
        <div className="mt-2 text-[12px] text-[var(--ink-faint)]">
          Terakhir diupload: &quot;{mutasiMeta.fileName}&quot; — {new Date(mutasiMeta.uploadedAt).toLocaleString("id-ID")} ({mutasiMeta.count} baris)
        </div>
      )}

      {!hasMutasiData && !mutasiHistory.length && (
        <div className="mt-4">
          <EmptyState>Belum ada data mutasi diupload. Upload file untuk melihat resume pemenuhan dan sisa kebutuhan rekrutmen di seluruh site.</EmptyState>
        </div>
      )}

      {hasMutasiData && (
        <>
          <SectionBlock title="Resume Pemenuhan vs Kebutuhan Rekrutmen (Semua Site)">
            <div className="mb-3 grid grid-cols-2 gap-3 md:grid-cols-4">
              <Card label="Total Kebutuhan (Deviasi Minus)" value={fmtNum(totalKebutuhan)} sub="seluruh site" tone="minus" />
              <Card label="Terpenuhi via Mutasi" value={fmtNum(totalTerpenuhi)} sub={`${totalKebutuhan > 0 ? ((totalTerpenuhi / totalKebutuhan) * 100).toFixed(1) : "0"}% dari kebutuhan`} />
              <Card label="Sisa Perlu Rekrutmen" value={fmtNum(totalSisa)} sub="belum tertutup mutasi" tone="minus" />
              <Card label="Site dengan Kebutuhan" value={String(sitesWithNeed)} sub={`dari ${store.sitesList.length} site terdaftar`} />
            </div>
            <div className="mb-3 flex flex-wrap items-end gap-2">
              <FilterSelect
                label="Site Tujuan"
                value={mutasiFilters.siteTujuan}
                onChange={(v) => store.setMutasiFilters({ siteTujuan: v })}
                options={store.sitesList}
                allLabel="Semua Site"
              />
              <FilterSelect
                label="Jabatan"
                value={mutasiFilters.jabatan}
                onChange={(v) => store.setMutasiFilters({ jabatan: v })}
                options={jabatanFilterOptions}
                allLabel="Semua Jabatan"
              />
              <button className="btn-ghost" onClick={() => store.setMutasiFilters({ siteTujuan: "", jabatan: "" })}>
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
                    <th className="border-b border-[var(--border)] py-1.5 pr-2 text-right">Sudah Mutasi Masuk</th>
                    <th className="border-b border-[var(--border)] py-1.5 pr-2 text-right">Sisa Perlu Rekrutmen</th>
                    <th className="border-b border-[var(--border)] py-1.5">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredNeeds.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-4 text-center text-[var(--ink-faint)]">
                        Tidak ada data untuk kombinasi filter ini.
                      </td>
                    </tr>
                  )}
                  {filteredNeeds.map((r, i) => {
                    let statusLabel: string, statusColor: string;
                    if (r.kebutuhan === 0) {
                      statusLabel = "Tanpa Kebutuhan";
                      statusColor = "var(--ink-faint)";
                    } else if (r.sisa <= 0) {
                      statusLabel = "Terpenuhi Mutasi";
                      statusColor = "var(--zero)";
                    } else {
                      statusLabel = r.sudah > 0 ? "Sebagian, Perlu Rekrutmen" : "Perlu Rekrutmen";
                      statusColor = "var(--minus)";
                    }
                    return (
                      <tr key={i}>
                        <td className="py-1.5 pr-2 font-semibold">{r.site}</td>
                        <td className="py-1.5 pr-2">{r.jabatan}</td>
                        <td className="num py-1.5 pr-2 text-right">{fmtNum(r.kebutuhan)}</td>
                        <td className="num py-1.5 pr-2 text-right">{fmtNum(r.sudah)}</td>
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
              Baris dengan status <b className="text-[var(--minus)]">Perlu Rekrutmen</b> berarti kekurangan tersebut belum tertutup oleh mutasi masuk.
            </div>
          </SectionBlock>

          <SectionBlock
            title="Data Mutasi Karyawan (Detail)"
            actions={
              <CountPill>
                {filteredRecords.length} dari {mutasiRecords.length} baris
              </CountPill>
            }
          >
            <div className="mb-3 flex flex-wrap items-end gap-2">
              <FilterText label="NRP" value={mutasiFilters.nrp} onChange={(v) => store.setMutasiFilters({ nrp: v })} placeholder="Cari NRP..." />
              <FilterText label="Nama" value={mutasiFilters.nama} onChange={(v) => store.setMutasiFilters({ nama: v })} placeholder="Cari nama..." />
              <FilterSelect label="Jabatan" value={mutasiFilters.jabatan} onChange={(v) => store.setMutasiFilters({ jabatan: v })} options={uniqueValues("jabatan")} allLabel="Semua Jabatan" />
              <FilterSelect label="Site Asal" value={mutasiFilters.siteAsal} onChange={(v) => store.setMutasiFilters({ siteAsal: v })} options={uniqueValues("siteAsal")} allLabel="Semua" />
              <FilterSelect label="Site Tujuan" value={mutasiFilters.siteTujuan} onChange={(v) => store.setMutasiFilters({ siteTujuan: v })} options={uniqueValues("siteTujuan")} allLabel="Semua" />
              <button className="btn-ghost" onClick={() => store.resetMutasiFilters()}>
                Reset Filter
              </button>
            </div>
            <div className="overflow-auto">
              <table className="w-full border-collapse text-[12.5px]">
                <thead>
                  <tr className="text-left text-[var(--ink-soft)]">
                    <th className="border-b border-[var(--border)] py-1.5 pr-2">NRP</th>
                    <th className="border-b border-[var(--border)] py-1.5 pr-2">Nama</th>
                    <th className="border-b border-[var(--border)] py-1.5 pr-2">Jabatan</th>
                    <th className="border-b border-[var(--border)] py-1.5 pr-2">Site Asal</th>
                    <th className="border-b border-[var(--border)] py-1.5 pr-2">Site Tujuan</th>
                    <th className="border-b border-[var(--border)] py-1.5">Progres Akhir</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-4 text-center text-[var(--ink-faint)]">
                        Tidak ada baris yang cocok dengan filter.
                      </td>
                    </tr>
                  )}
                  {filteredRecords.map((r, i) => (
                    <tr key={i}>
                      <td className="num py-1.5 pr-2">{r.nrp || "-"}</td>
                      <td className="py-1.5 pr-2">{r.nama || "-"}</td>
                      <td className="py-1.5 pr-2">{r.jabatan || "-"}</td>
                      <td className="py-1.5 pr-2">{r.siteAsal || "-"}</td>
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
        history={mutasiHistory}
        label="Mutasi"
        dialog={dialog}
        onRestore={(id) => store.restoreMutasiHistory(id)}
        onRemove={(id) => store.removeMutasiHistory(id)}
      />
    </div>
  );
}

function FilterText({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-soft)]">{label}</label>
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-[13px] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]"
      />
    </div>
  );
}

function FilterSelect({ label, value, onChange, options, allLabel }: { label: string; value: string; onChange: (v: string) => void; options: string[]; allLabel: string }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-soft)]">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-w-[150px] rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-[13px] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]"
      >
        <option value="">{allLabel}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </div>
  );
}

export { FilterText, FilterSelect };
