"use client";

import { getDeviationRowsFor } from "@/lib/aggregates";
import { recommendationFor } from "@/lib/aggregates";
import { fmtMonth, fmtNum, fmtSigned } from "@/lib/format";
import { CountPill, EmptyState } from "./ui/shared";
import type { DeviationRow } from "@/lib/types";
import type { MppStore } from "@/hooks/useMppStore";

function ReportTable({ rows }: { rows: DeviationRow[] }) {
  if (!rows.length) return <EmptyState>Tidak ada data pada kategori ini.</EmptyState>;
  return (
    <div className="overflow-auto">
      <table className="w-full border-collapse text-[12.5px]">
        <thead>
          <tr className="text-left text-[var(--ink-soft)]">
            <th className="border-b border-[var(--border)] py-1.5 pr-2">Departemen</th>
            <th className="border-b border-[var(--border)] py-1.5 pr-2">Jabatan</th>
            <th className="border-b border-[var(--border)] py-1.5 pr-2 text-right">Plan</th>
            <th className="border-b border-[var(--border)] py-1.5 pr-2 text-right">Aktual</th>
            <th className="border-b border-[var(--border)] py-1.5 pr-2 text-right">Deviasi</th>
            <th className="border-b border-[var(--border)] py-1.5">Rekomendasi Pemenuhan</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td className="py-1.5 pr-2">{r.dept}</td>
              <td className="py-1.5 pr-2">{r.jabatan}</td>
              <td className="num py-1.5 pr-2 text-right">{fmtNum(r.plan)}</td>
              <td className="num py-1.5 pr-2 text-right">{fmtNum(r.aktual)}</td>
              <td className={`num py-1.5 pr-2 text-right font-bold ${r.dev < 0 ? "text-[var(--minus)]" : "text-[var(--plus)]"}`}>{fmtSigned(r.dev)}</td>
              <td className="py-1.5 text-[var(--ink-soft)]">{recommendationFor(r.dev, r.dept)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ReportTab({ store }: { store: MppStore }) {
  const rows = getDeviationRowsFor(store.siteRows);
  const minusRows = rows.filter((r) => r.dev < 0).sort((a, b) => a.dev - b.dev);
  const plusRows = rows.filter((r) => r.dev > 0).sort((a, b) => b.dev - a.dev);

  return (
    <div>
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <div className="text-[14px] font-bold text-[var(--ink)]">
          {store.currentSite} — {fmtMonth(store.siteBulan)}
        </div>
        <button className="btn-ghost" onClick={() => window.print()}>
          🖨️ Cetak / Simpan PDF
        </button>
      </div>

      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-[14px] font-bold">Kekurangan Tenaga Kerja (Deviasi Minus)</h3>
          <CountPill tone="minus">{minusRows.length} jabatan</CountPill>
        </div>
        <ReportTable rows={minusRows} />
      </div>

      <div className="mt-6">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-[14px] font-bold">Kelebihan Tenaga Kerja (Deviasi Plus)</h3>
          <CountPill tone="plus">{plusRows.length} jabatan</CountPill>
        </div>
        <ReportTable rows={plusRows} />
      </div>
    </div>
  );
}
