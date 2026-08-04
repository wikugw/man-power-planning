"use client";

import { computeAggregatesFor, computeCombinedNeeds, getDeviationRowsFor } from "@/lib/aggregates";
import { fmtMonth, fmtNum, fmtSigned } from "@/lib/format";
import { Card, SectionBlock } from "./ui/shared";
import type { MppStore } from "@/hooks/useMppStore";
import type { DeviationRow } from "@/lib/types";

function MiniDevTable({ rows, showSite }: { rows: (DeviationRow & { site?: string })[]; showSite?: boolean }) {
  if (!rows.length) {
    return <div className="rounded-lg border border-dashed border-[var(--border-strong)] p-4 text-center text-[12.5px] text-[var(--ink-faint)]">Tidak ada data.</div>;
  }
  return (
    <table className="w-full border-collapse text-[12.5px]">
      <thead>
        <tr className="text-left text-[var(--ink-soft)]">
          <th className="border-b border-[var(--border)] py-1.5 pr-2">#</th>
          {showSite && <th className="border-b border-[var(--border)] py-1.5 pr-2">Site</th>}
          <th className="border-b border-[var(--border)] py-1.5 pr-2">Jabatan</th>
          <th className="border-b border-[var(--border)] py-1.5 pr-2 text-right">Plan</th>
          <th className="border-b border-[var(--border)] py-1.5 pr-2 text-right">Aktual</th>
          <th className="border-b border-[var(--border)] py-1.5 text-right">Deviasi</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, idx) => (
          <tr key={idx}>
            <td className="num py-1 pr-2">{idx + 1}</td>
            {showSite && <td className="py-1 pr-2 font-semibold">{r.site}</td>}
            <td className="py-1 pr-2">
              {r.jabatan}
              <div className="text-[11px] text-[var(--ink-faint)]">{r.dept}</div>
            </td>
            <td className="num py-1 pr-2 text-right">{fmtNum(r.plan)}</td>
            <td className="num py-1 pr-2 text-right">{fmtNum(r.aktual)}</td>
            <td className={`num py-1 text-right font-bold ${r.dev < 0 ? "text-[var(--minus)]" : "text-[var(--plus)]"}`}>{fmtSigned(r.dev)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function CombinedFulfillmentBlock({ store, site }: { store: MppStore; site: string | null }) {
  const all = computeCombinedNeeds(store.sitesList, store.getSiteRowsFor, store.mutasiRecords, store.rekrutmenRecords);
  const rows = site ? all.filter((r) => r.site.trim().toLowerCase() === site.trim().toLowerCase()) : all;
  const kebutuhan = rows.reduce((a, r) => a + r.kebutuhan, 0);
  const mutasi = rows.reduce((a, r) => a + r.mutasiMasuk, 0);
  const rekrutmen = rows.reduce((a, r) => a + r.rekrutmenMasuk, 0);
  const sisa = rows.reduce((a, r) => a + r.sisa, 0);
  return (
    <SectionBlock title={`Status Pemenuhan Akhir — Mutasi + Rekrutmen${site ? ` (${site})` : " (Seluruh Site)"}`}>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card label="Kebutuhan (Deviasi Minus)" value={fmtNum(kebutuhan)} tone="minus" />
        <Card label="Terpenuhi via Mutasi" value={fmtNum(mutasi)} />
        <Card label="Terpenuhi via Rekrutmen" value={fmtNum(rekrutmen)} />
        <Card label="Sisa Perlu Direkrut" value={fmtNum(sisa)} tone="minus" />
      </div>
      <div className="mt-2 text-[12px] text-[var(--ink-faint)]">
        Rincian per site &amp; jabatan ada di tab <b className="text-[var(--ink)]">Pemenuhan Rekrutmen</b>.
      </div>
    </SectionBlock>
  );
}

export function DashboardTab({ store }: { store: MppStore }) {
  const { siteRows, currentSite, siteBulan } = store;
  const agg = computeAggregatesFor(siteRows);
  const fulfillment = agg.totalPlan > 0 ? (agg.totalAktual / agg.totalPlan) * 100 : 0;

  const deptRows = Object.entries(agg.byDept).map(([dept, v]) => ({ dept, plan: v.plan, aktual: v.aktual, dev: v.aktual - v.plan }));
  const maxAbs = Math.max(1, ...deptRows.map((d) => Math.abs(d.dev)));

  const devRows = getDeviationRowsFor(siteRows);
  const top10Minus = devRows.filter((r) => r.dev < 0).sort((a, b) => a.dev - b.dev).slice(0, 10);
  const top10Plus = devRows.filter((r) => r.dev > 0).sort((a, b) => b.dev - a.dev).slice(0, 10);

  return (
    <div>
      <div className="text-[14px] font-bold text-[var(--ink)]">
        {currentSite} — {fmtMonth(siteBulan)}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <Card label="Total Plan" value={fmtNum(agg.totalPlan)} sub="Kebutuhan tenaga kerja" />
        <Card label="Total Aktual" value={fmtNum(agg.totalAktual)} sub="Tenaga kerja saat ini" />
        <Card label="Total Deviasi" value={fmtSigned(agg.totalDev)} sub="Aktual − Plan" tone={agg.totalDev < 0 ? "minus" : agg.totalDev > 0 ? "plus" : "none"} />
        <Card label="Tingkat Pemenuhan" value={`${fulfillment.toFixed(1)}%`} sub="Aktual / Plan" />
        <Card label="Jabatan Kekurangan" value={String(agg.countMinus)} sub={`${fmtNum(Math.abs(agg.sumMinus))} orang perlu dipenuhi`} tone="minus" />
        <Card label="Jabatan Kelebihan" value={String(agg.countPlus)} sub={`${fmtNum(agg.sumPlus)} orang di atas plan`} tone="plus" />
      </div>

      <SectionBlock title="Deviasi per Departemen">
        <div className="flex flex-col gap-2">
          {deptRows.map((d) => {
            const pct = Math.min(100, (Math.abs(d.dev) / maxAbs) * 100);
            const cls = d.dev < 0 ? "bg-[var(--minus)]" : d.dev > 0 ? "bg-[var(--plus)]" : "bg-[var(--zero)]";
            const textCls = d.dev < 0 ? "text-[var(--minus)]" : d.dev > 0 ? "text-[var(--plus)]" : "text-[var(--zero)]";
            return (
              <div key={d.dept} className="grid grid-cols-[140px_1fr_70px] items-center gap-2 text-[12px]">
                <div className="truncate text-[var(--ink-soft)]" title={d.dept}>
                  {d.dept}
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                  <div className={`h-full rounded-full ${cls}`} style={{ width: `${pct}%` }} />
                </div>
                <div className={`num text-right font-semibold ${textCls}`}>{fmtSigned(d.dev)}</div>
              </div>
            );
          })}
        </div>
      </SectionBlock>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <SectionBlock title="Top 10 Jabatan Perlu Pemenuhan (Deviasi Minus)">
          <MiniDevTable rows={top10Minus} />
        </SectionBlock>
        <SectionBlock title="Top 10 Jabatan MP Over (Deviasi Plus)">
          <MiniDevTable rows={top10Plus} />
        </SectionBlock>
      </div>

      <CombinedFulfillmentBlock store={store} site={currentSite} />
    </div>
  );
}

export { MiniDevTable };
