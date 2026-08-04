"use client";

import { useState } from "react";
import type { MppStore } from "@/hooks/useMppStore";
import type { useDialog } from "./ui/Dialog";

interface TopBarProps {
  store: MppStore;
  dialog: ReturnType<typeof useDialog>;
  onBulkImportClick: () => void;
  onDownloadMultiTemplate: () => void;
}

export function TopBar({ store, dialog, onBulkImportClick, onDownloadMultiTemplate }: TopBarProps) {
  const { sitesList, currentSite, siteBulan, dirty } = store;
  const [savedFlash, setSavedFlash] = useState<"save" | "version" | null>(null);

  async function handleAddSite() {
    const result = await dialog.openModal({
      title: "Buat Site / MPP Baru",
      message:
        "Masukkan nama site baru dan bulan berjalannya. Data Plan/Aktual akan mulai dari kosong (bisa diisi lewat paste atau upload Excel).",
      showInput: true,
      showMonth: true,
      confirmText: "Buat Site",
      danger: false,
    });
    if (!result || !result.value) return;
    if (store.siteNameTaken(result.value)) {
      await dialog.alertDialog("Nama Sudah Dipakai", `Site dengan nama "${result.value}" sudah ada. Silakan pilih nama lain.`);
      return;
    }
    await store.createSite(result.value, result.month);
  }

  async function handleDeleteSite() {
    if (!currentSite) return;
    const ok = await dialog.confirm(
      "Hapus Site",
      `Hapus site "${currentSite}" beserta seluruh data dan riwayatnya? Tindakan ini tidak bisa dibatalkan.`,
      "Ya, Hapus",
      "Batal"
    );
    if (!ok) return;
    await store.deleteSite();
  }

  async function handleSave(asNewVersion: boolean) {
    await store.save(asNewVersion);
    setSavedFlash(asNewVersion ? "version" : "save");
    setTimeout(() => setSavedFlash(null), 1200);
  }

  if (!sitesList.length) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[13px] text-[var(--ink-soft)]">Belum ada site.</span>
        <button onClick={onDownloadMultiTemplate} className="btn-ghost">
          ⬇️ Template Banyak Site
        </button>
        <button onClick={onBulkImportClick} className="btn-primary">
          📥 Import Banyak Site (Excel)
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-end gap-2.5">
      <div className="flex flex-col gap-1">
        <label className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Site</label>
        <select
          value={currentSite ?? ""}
          onChange={(e) => store.selectSite(e.target.value)}
          className="min-w-[180px] rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-[13.5px] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]"
        >
          {sitesList.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Bulan Berjalan</label>
        <input
          type="month"
          value={siteBulan}
          onChange={(e) => store.updateBulan(e.target.value)}
          className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-[13.5px] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]"
        />
      </div>
      <button onClick={handleAddSite} className="btn-ghost">
        + Site Baru
      </button>
      <button onClick={onBulkImportClick} className="btn-ghost">
        📥 Import Banyak Site
      </button>
      <button onClick={onDownloadMultiTemplate} className="btn-ghost">
        ⬇️ Template Banyak Site
      </button>
      {dirty && (
        <span className="rounded-full bg-[var(--plus-bg)] px-2.5 py-1 text-[11.5px] font-semibold text-[var(--plus)]">
          ● Perubahan belum disimpan
        </span>
      )}
      <button
        onClick={() => handleSave(false)}
        disabled={!dirty}
        className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
      >
        {savedFlash === "save" ? "Tersimpan ✓" : "Simpan"}
      </button>
      <button onClick={() => handleSave(true)} className="btn-ghost">
        {savedFlash === "version" ? "Tersimpan ✓" : "Simpan Versi Baru"}
      </button>
      <button onClick={handleDeleteSite} className="btn-ghost text-[var(--minus)] border-[var(--minus-border)]">
        Hapus Site
      </button>
    </div>
  );
}
