import { fmtSigned } from "@/lib/format";

export function DevChip({ dev }: { dev: number }) {
  const cls =
    dev < 0
      ? "text-[var(--minus)] bg-[var(--minus-bg)] border-[var(--minus-border)]"
      : dev > 0
      ? "text-[var(--plus)] bg-[var(--plus-bg)] border-[var(--plus-border)]"
      : "text-[var(--zero)] bg-[var(--zero-bg)] border-[var(--border)]";
  const arrow = dev < 0 ? "▼" : dev > 0 ? "▲" : "•";
  return (
    <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[12.5px] font-semibold tabular-nums ${cls}`}>
      {arrow} {fmtSigned(dev)}
    </span>
  );
}

export function Card({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "minus" | "plus" | "none";
}) {
  const toneCls =
    tone === "minus"
      ? "border-[var(--minus-border)] bg-[var(--minus-bg)]"
      : tone === "plus"
      ? "border-[var(--plus-border)] bg-[var(--plus-bg)]"
      : "border-[var(--border)] bg-[var(--surface)]";
  return (
    <div className={`rounded-xl border p-4 shadow-sm ${toneCls}`}>
      <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-soft)]">{label}</div>
      <div className="mt-1 font-mono text-[22px] font-extrabold tabular-nums text-[var(--ink)]">{value}</div>
      {sub && <div className="mt-0.5 text-[11.5px] text-[var(--ink-faint)]">{sub}</div>}
    </div>
  );
}

export function SectionBlock({ title, children, actions }: { title: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mt-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[14px] font-bold text-[var(--ink)]">{title}</h3>
        {actions}
      </div>
      {children}
    </div>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return <div className="rounded-lg border border-dashed border-[var(--border-strong)] p-6 text-center text-[13px] text-[var(--ink-faint)]">{children}</div>;
}

export function CountPill({ children, tone }: { children: React.ReactNode; tone?: "minus" | "plus" | "accent" }) {
  const cls =
    tone === "minus"
      ? "text-[var(--minus)] bg-[var(--minus-bg)]"
      : tone === "plus"
      ? "text-[var(--plus)] bg-[var(--plus-bg)]"
      : "text-[var(--accent)] bg-[var(--accent-soft)]";
  return <span className={`rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${cls}`}>{children}</span>;
}
