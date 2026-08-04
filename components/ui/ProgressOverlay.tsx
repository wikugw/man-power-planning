"use client";

interface ProgressOverlayProps {
  visible: boolean;
  pct: number;
  title: string;
  sub?: string;
}

export function ProgressOverlay({ visible, pct, title, sub }: ProgressOverlayProps) {
  if (!visible) return null;
  const clamped = Math.min(100, Math.max(0, pct));
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-sm rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-xl">
        <div className="text-[14px] font-bold text-[var(--ink)]">
          {title} ({Math.round(clamped)}%)
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
          <div
            className="h-full rounded-full bg-[var(--accent)] transition-all duration-150"
            style={{ width: `${clamped}%` }}
          />
        </div>
        {sub && <div className="mt-2 text-[12.5px] text-[var(--ink-soft)]">{sub}</div>}
      </div>
    </div>
  );
}
