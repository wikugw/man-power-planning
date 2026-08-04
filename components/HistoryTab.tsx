"use client";

import { fmtNum, fmtSigned } from "@/lib/format";
import { EmptyState } from "./ui/shared";
import type { MppStore } from "@/hooks/useMppStore";
import type { useDialog } from "./ui/Dialog";

export function HistoryTab({ store, dialog, onRestored }: { store: MppStore; dialog: ReturnType<typeof useDialog>; onRestored: () => void }) {
  const { historyCache } = store;

  if (!historyCache.length) {
    return (
      <EmptyState>
        Belum ada versi tersimpan. Gunakan tombol <b className="text-[var(--ink)]">Simpan Versi Baru</b> di bagian atas setiap kali plan
        berubah, agar riwayatnya tetap tersimpan di sini.
      </EmptyState>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      {historyCache.map((v) => {
        let totalPlan = 0,
          totalAktual = 0;
        v.rows.forEach((r) => {
          totalPlan += r.plan || 0;
          totalAktual += r.aktual || 0;
        });
        const dev = totalAktual - totalPlan;
        return (
          <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
            <div>
              <div className="text-[13.5px] font-bold">{v.label}</div>
              <div className="text-[11.5px] text-[var(--ink-faint)]">Disimpan {new Date(v.savedAt).toLocaleString("id-ID")}</div>
            </div>
            <div className="flex gap-4 text-[12px]">
              <div>
                Plan <b className="num">{fmtNum(totalPlan)}</b>
              </div>
              <div>
                Aktual <b className="num">{fmtNum(totalAktual)}</b>
              </div>
              <div>
                Deviasi{" "}
                <b className={`num ${dev < 0 ? "text-[var(--minus)]" : dev > 0 ? "text-[var(--plus)]" : "text-[var(--zero)]"}`}>{fmtSigned(dev)}</b>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                className="btn-ghost"
                onClick={async () => {
                  const ok = await dialog.confirm(
                    "Pulihkan Versi",
                    `Pulihkan data aktif ke versi "${v.label}" (${new Date(v.savedAt).toLocaleDateString("id-ID")})? Data yang belum disimpan saat ini akan hilang.`,
                    "Ya, Pulihkan",
                    "Batal",
                    false
                  );
                  if (!ok) return;
                  store.restoreVersion(v);
                  onRestored();
                }}
              >
                Pulihkan ke Data Aktif
              </button>
              <button
                className="btn-ghost text-[var(--minus)] border-[var(--minus-border)]"
                onClick={async () => {
                  const ok = await dialog.confirm("Hapus Versi", "Hapus versi ini dari riwayat?", "Ya, Hapus", "Batal");
                  if (!ok) return;
                  store.removeVersion(v.id);
                }}
              >
                Hapus
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
