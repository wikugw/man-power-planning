"use client";

import { SectionBlock } from "./shared";
import type { useDialog } from "./Dialog";
import type { UploadHistoryEntry } from "@/lib/types";

export function UploadHistorySection<T>({
  history,
  label,
  dialog,
  onRestore,
  onRemove,
}: {
  history: UploadHistoryEntry<T>[];
  label: string;
  dialog: ReturnType<typeof useDialog>;
  onRestore: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  if (!history.length) return null;
  return (
    <SectionBlock title={`Riwayat Upload ${label}`}>
      <div className="mb-2.5 text-[12px] text-[var(--ink-faint)]">
        Setiap kali upload atau hapus data baru, data {label.toLowerCase()} yang sedang aktif otomatis diarsipkan di sini dulu sebelum
        digantikan — jadi tidak hilang begitu saja.
      </div>
      <div className="flex flex-col gap-2">
        {history.map((v) => (
          <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border)] p-3">
            <div>
              <div className="text-[13px] font-semibold">{v.fileName}</div>
              <div className="text-[11.5px] text-[var(--ink-faint)]">
                Diupload {new Date(v.uploadedAt).toLocaleString("id-ID")} — {v.count} baris
              </div>
            </div>
            <div className="flex gap-2">
              <button
                className="btn-ghost"
                onClick={async () => {
                  const ok = await dialog.confirm(
                    "Pulihkan Riwayat",
                    `Pulihkan data ${label.toLowerCase()} ke versi upload "${v.fileName}" (${new Date(v.uploadedAt).toLocaleString(
                      "id-ID"
                    )})? Data ${label.toLowerCase()} yang sedang aktif akan diarsipkan dulu sebelum digantikan.`,
                    "Ya, Pulihkan",
                    "Batal",
                    false
                  );
                  if (ok) onRestore(v.id);
                }}
              >
                Pulihkan
              </button>
              <button
                className="btn-ghost text-[var(--minus)] border-[var(--minus-border)]"
                onClick={async () => {
                  const ok = await dialog.confirm(
                    "Hapus dari Riwayat",
                    "Hapus versi upload ini dari riwayat secara permanen? Tindakan ini tidak bisa dibatalkan.",
                    "Ya, Hapus",
                    "Batal"
                  );
                  if (ok) onRemove(v.id);
                }}
              >
                Hapus dari Riwayat
              </button>
            </div>
          </div>
        ))}
      </div>
    </SectionBlock>
  );
}
