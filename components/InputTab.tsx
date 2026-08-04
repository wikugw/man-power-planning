"use client";

import { useCallback, useRef } from "react";
import { MASTER_DATA, MASTER_ROW_COUNT } from "@/lib/master-data";
import { downloadSiteTemplate, handleExcelFile } from "@/lib/excel";
import { DevChip } from "./ui/shared";
import type { MppStore } from "@/hooks/useMppStore";
import type { useDialog } from "./ui/Dialog";

interface InputTabProps {
  store: MppStore;
  dialog: ReturnType<typeof useDialog>;
}

export function InputTab({ store, dialog }: InputTabProps) {
  const { siteRows, currentSite, siteBulan, lastUploadResult } = store;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onCellChange = useCallback(
    (rowIndex: number, field: "plan" | "aktual", raw: string) => {
      const val = parseFloat(raw.replace(/[^\d.-]/g, "")) || 0;
      store.updateCell(rowIndex, field, val);
    },
    [store]
  );

  const onPaste = useCallback(
    (e: React.ClipboardEvent<HTMLInputElement>, rowIndex: number, colIndex: number) => {
      const text = e.clipboardData.getData("text");
      if (!text) return;
      e.preventDefault();
      store.pasteBlock(rowIndex, colIndex, text);
    },
    [store]
  );

  async function onUploadFile(file: File) {
    const outcome = await handleExcelFile(file, siteRows);
    if ("error" in outcome) {
      await dialog.alertDialog("Gagal Membaca File", outcome.error);
      return;
    }
    store.applyRowsWholesale(outcome.rows, outcome.result);
  }

  let prevDept: string | null = null;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2.5">
        <button className="btn-ghost" onClick={() => currentSite && downloadSiteTemplate(currentSite, siteBulan, siteRows)}>
          ⬇️ Unduh Excel (Template &amp; Data Saat Ini)
        </button>
        <button className="btn-ghost" onClick={() => fileInputRef.current?.click()}>
          ⬆️ Upload Excel
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUploadFile(file);
            e.target.value = "";
          }}
        />
        <span className="text-[12px] text-[var(--ink-faint)]">Format kolom: Departemen, Jabatan, Plan, Aktual</span>
      </div>

      {lastUploadResult && (
        <div
          className={`mt-3 flex items-start justify-between gap-3 rounded-lg border p-3 text-[12.5px] ${
            lastUploadResult.unmatched.length
              ? "border-[var(--plus-border)] bg-[var(--plus-bg)]"
              : "border-[var(--zero)]/30 bg-[var(--zero-bg)]"
          }`}
        >
          <div>
            <b>
              {lastUploadResult.matched} dari {lastUploadResult.total} baris berhasil diisi
            </b>{" "}
            dari file &quot;{lastUploadResult.fileName}&quot;.
            {lastUploadResult.unmatched.length > 0 && (
              <div className="mt-1">
                {lastUploadResult.unmatched.length} baris tidak dikenali (cek ejaan Departemen/Jabatan agar sama persis dengan template):
                <ul className="mt-1 list-inside list-disc">
                  {lastUploadResult.unmatched.slice(0, 8).map((u, i) => (
                    <li key={i}>
                      {u.dept} — {u.jabatan}
                    </li>
                  ))}
                </ul>
                {lastUploadResult.unmatched.length > 8 && (
                  <div>...dan {lastUploadResult.unmatched.length - 8} lainnya.</div>
                )}
              </div>
            )}
          </div>
          <button className="shrink-0 text-[var(--ink-faint)] hover:text-[var(--ink)]" onClick={() => store.setLastUploadResult(null)}>
            ✕
          </button>
        </div>
      )}

      <div className="mt-3 flex items-start gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[12.5px] text-[var(--ink-soft)]">
        <span>📋</span>
        <span>
          Klik salah satu kolom <b>Plan</b> atau <b>Aktual</b> lalu <b>paste (Ctrl+V)</b> dari Excel/Spreadsheet — nilai akan
          otomatis mengisi ke bawah &amp; ke samping mengikuti urutan baris ini. Kolom <b>Deviasi</b> dihitung otomatis
          (Aktual − Plan).
        </span>
      </div>

      <div className="mt-3 max-h-[70vh] overflow-auto rounded-xl border border-[var(--border)]">
        <table className="w-full border-collapse text-[13px]">
          <thead className="sticky top-0 z-10 bg-[var(--surface-2)]">
            <tr>
              <th className="border-b border-[var(--border)] px-3 py-2 text-left font-semibold text-[var(--ink-soft)]">Departemen</th>
              <th className="border-b border-[var(--border)] px-3 py-2 text-left font-semibold text-[var(--ink-soft)]">Jabatan</th>
              <th className="border-b border-[var(--border)] px-3 py-2 text-right font-semibold text-[var(--ink-soft)]">Plan</th>
              <th className="border-b border-[var(--border)] px-3 py-2 text-right font-semibold text-[var(--ink-soft)]">Aktual</th>
              <th className="border-b border-[var(--border)] px-3 py-2 text-right font-semibold text-[var(--ink-soft)]">Deviasi</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: MASTER_ROW_COUNT }, (_, i) => {
              const item = MASTER_DATA[i];
              const isFirst = item.dept !== prevDept;
              prevDept = item.dept;
              const row = siteRows[i] || { plan: 0, aktual: 0 };
              const dev = (row.aktual || 0) - (row.plan || 0);
              return (
                <tr key={i} className={isFirst ? "border-t-2 border-t-[var(--border-strong)]" : ""}>
                  <td className="px-3 py-1.5 align-top text-[12.5px] font-semibold text-[var(--ink)]">{isFirst ? item.dept : ""}</td>
                  <td className="px-3 py-1.5 align-top text-[var(--ink-soft)]">{item.jabatan}</td>
                  <td className="px-2 py-1">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={row.plan || ""}
                      onChange={(e) => onCellChange(i, "plan", e.target.value)}
                      onPaste={(e) => onPaste(e, i, 0)}
                      className="num w-24 rounded-md border border-transparent bg-transparent px-2 py-1 text-right outline-none hover:border-[var(--border)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:ring-2 focus:ring-[var(--accent-soft)]"
                    />
                  </td>
                  <td className="px-2 py-1">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={row.aktual || ""}
                      onChange={(e) => onCellChange(i, "aktual", e.target.value)}
                      onPaste={(e) => onPaste(e, i, 1)}
                      className="num w-24 rounded-md border border-transparent bg-transparent px-2 py-1 text-right outline-none hover:border-[var(--border)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:ring-2 focus:ring-[var(--accent-soft)]"
                    />
                  </td>
                  <td className="px-3 py-1.5 text-right">
                    <DevChip dev={dev} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
