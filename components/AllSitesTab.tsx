"use client";

import { useEffect, useState } from "react";
import { computeAggregatesFor, getDeviationRowsFor } from "@/lib/aggregates";
import { fmtMonth, fmtNum, fmtSigned } from "@/lib/format";
import { Card, SectionBlock } from "./ui/shared";
import { CombinedFulfillmentBlock, MiniDevTable } from "./DashboardTab";
import type { MppStore } from "@/hooks/useMppStore";
import type { DeviationRow } from "@/lib/types";

export function AllSitesTab({ store, onGotoSiteDashboard }: { store: MppStore; onGotoSiteDashboard: (site: string) => void }) {
  const [loading, setLoading] = useState(true);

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

  if (loading) {
    return <div className="rounded-lg border border-dashed border-[var(--border-strong)] p-6 text-center text-[13px] text-[var(--ink-faint)]">Memuat data seluruh site…</div>;
  }

  const siteSummaries = store.sitesList
    .map((site) => {
      const rows = store.getSiteRowsFor(site);
      const agg = computeAggregatesFor(rows);
      const fulfillment = agg.totalPlan > 0 ? (agg.totalAktual / agg.totalPlan) * 100 : 0;
      return { site, bulan: store.getSiteBulanFor(site), agg, fulfillment };
    })
    .sort((a, b) => b.agg.totalPlan - a.agg.totalPlan);

  const grand = siteSummaries.reduce(
    (acc, s) => {
      acc.totalPlan += s.agg.totalPlan;
      acc.totalAktual += s.agg.totalAktual;
      acc.countMinus += s.agg.countMinus;
      acc.countPlus += s.agg.countPlus;
      acc.sumMinus += s.agg.sumMinus;
      acc.sumPlus += s.agg.sumPlus;
      return acc;
    },
    { totalPlan: 0, totalAktual: 0, countMinus: 0, countPlus: 0, sumMinus: 0, sumPlus: 0 }
  );
  const grandFulfillment = grand.totalPlan > 0 ? (grand.totalAktual / grand.totalPlan) * 100 : 0;
  const grandDev = grand.totalAktual - grand.totalPlan;

  const combinedMinus: (DeviationRow & { site: string })[] = [];
  const combinedPlus: (DeviationRow & { site: string })[] = [];
  store.sitesList.forEach((site) => {
    const rows = store.getSiteRowsFor(site);
    getDeviationRowsFor(rows).forEach((d) => {
      const withSite = { ...d, site };
      if (d.dev < 0) combinedMinus.push(withSite);
      else combinedPlus.push(withSite);
    });
  });
  combinedMinus.sort((a, b) => a.dev - b.dev);
  combinedPlus.sort((a, b) => b.dev - a.dev);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[14px] font-bold text-[var(--ink)]">Ringkasan Seluruh Site ({store.sitesList.length} site terdaftar)</div>
        <button className="btn-ghost" onClick={() => { store.refreshAllSitesCache(); }}>
          🔄 Refresh Data
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <Card label="Total Plan (Semua Site)" value={fmtNum(grand.totalPlan)} />
        <Card label="Total Aktual (Semua Site)" value={fmtNum(grand.totalAktual)} />
        <Card label="Total Deviasi" value={fmtSigned(grandDev)} tone={grandDev < 0 ? "minus" : grandDev > 0 ? "plus" : "none"} />
        <Card label="Tingkat Pemenuhan Rata-rata" value={`${grandFulfillment.toFixed(1)}%`} />
        <Card label="Total Jabatan Kekurangan" value={String(grand.countMinus)} sub={`${fmtNum(Math.abs(grand.sumMinus))} orang, seluruh site`} tone="minus" />
        <Card label="Total Jabatan Kelebihan" value={String(grand.countPlus)} sub={`${fmtNum(grand.sumPlus)} orang, seluruh site`} tone="plus" />
      </div>

      <SectionBlock title="Perbandingan Antar Site">
        <div className="overflow-auto">
          <table className="w-full border-collapse text-[12.5px]">
            <thead>
              <tr className="text-left text-[var(--ink-soft)]">
                <th className="border-b border-[var(--border)] py-1.5 pr-2">Site</th>
                <th className="border-b border-[var(--border)] py-1.5 pr-2">Bulan Berjalan</th>
                <th className="border-b border-[var(--border)] py-1.5 pr-2 text-right">Total Plan</th>
                <th className="border-b border-[var(--border)] py-1.5 pr-2 text-right">Total Aktual</th>
                <th className="border-b border-[var(--border)] py-1.5 pr-2 text-right">Deviasi</th>
                <th className="border-b border-[var(--border)] py-1.5 pr-2 text-right">Jabatan Minus</th>
                <th className="border-b border-[var(--border)] py-1.5 pr-2 text-right">Jabatan Plus</th>
                <th className="border-b border-[var(--border)] py-1.5 text-right">Pemenuhan</th>
              </tr>
            </thead>
            <tbody>
              {siteSummaries.map((s) => (
                <tr
                  key={s.site}
                  className="cursor-pointer hover:bg-[var(--surface-2)]"
                  onClick={() => onGotoSiteDashboard(s.site)}
                >
                  <td className="py-1.5 pr-2 font-bold">
                    {s.site}
                    {s.site === store.currentSite && <span className="ml-1 text-[11px] font-normal text-[var(--ink-faint)]">(aktif)</span>}
                  </td>
                  <td className="py-1.5 pr-2">{fmtMonth(s.bulan)}</td>
                  <td className="num py-1.5 pr-2 text-right">{fmtNum(s.agg.totalPlan)}</td>
                  <td className="num py-1.5 pr-2 text-right">{fmtNum(s.agg.totalAktual)}</td>
                  <td className={`num py-1.5 pr-2 text-right font-bold ${s.agg.totalDev < 0 ? "text-[var(--minus)]" : s.agg.totalDev > 0 ? "text-[var(--plus)]" : "text-[var(--zero)]"}`}>
                    {fmtSigned(s.agg.totalDev)}
                  </td>
                  <td className="num py-1.5 pr-2 text-right text-[var(--minus)]">{s.agg.countMinus}</td>
                  <td className="num py-1.5 pr-2 text-right text-[var(--plus)]">{s.agg.countPlus}</td>
                  <td className="num py-1.5 text-right">{s.fulfillment.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-2 text-[12px] text-[var(--ink-faint)]">Klik salah satu baris site untuk membuka Dashboard site tersebut.</div>
      </SectionBlock>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <SectionBlock title="Top 10 Jabatan Perlu Pemenuhan — Seluruh Site">
          <MiniDevTable rows={combinedMinus.slice(0, 10)} showSite />
        </SectionBlock>
        <SectionBlock title="Top 10 Jabatan MP Over — Seluruh Site">
          <MiniDevTable rows={combinedPlus.slice(0, 10)} showSite />
        </SectionBlock>
      </div>

      <CombinedFulfillmentBlock store={store} site={null} />
    </div>
  );
}
