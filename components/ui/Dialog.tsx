"use client";

import { useCallback, useRef, useState } from "react";

export interface ModalOptions {
  title: string;
  message: string;
  showInput?: boolean;
  showMonth?: boolean;
  inputValue?: string;
  monthValue?: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}

export interface ModalResult {
  value: string;
  month: string;
}

interface ModalState extends ModalOptions {
  open: boolean;
}

const initialState: ModalState = {
  open: false,
  title: "",
  message: "",
};

/**
 * Promise-based modal dialog, replacing the browser's native confirm()/prompt().
 * `confirm`, `alertDialog`, and `openModal` all resolve once the user acts.
 */
export function useDialog() {
  const [state, setState] = useState<ModalState>(initialState);
  const [inputValue, setInputValue] = useState("");
  const [monthValue, setMonthValue] = useState("");
  const resolverRef = useRef<((result: ModalResult | null) => void) | null>(null);

  const openModal = useCallback((options: ModalOptions): Promise<ModalResult | null> => {
    setState({ ...options, open: true });
    setInputValue(options.inputValue || "");
    setMonthValue(options.monthValue || "");
    return new Promise((resolve) => {
      resolverRef.current = resolve;
    });
  }, []);

  const close = useCallback((result: ModalResult | null) => {
    setState((s) => ({ ...s, open: false }));
    resolverRef.current?.(result);
    resolverRef.current = null;
  }, []);

  const confirm = useCallback(
    async (title: string, message: string, confirmText = "Ya", cancelText = "Batal", danger = true) => {
      const result = await openModal({ title, message, confirmText, cancelText, danger });
      return result !== null;
    },
    [openModal]
  );

  const alertDialog = useCallback(
    async (title: string, message: string) => {
      await openModal({ title, message, confirmText: "OK", cancelText: "" });
    },
    [openModal]
  );

  const modalProps = {
    ...state,
    inputValue,
    monthValue,
    onInputChange: setInputValue,
    onMonthChange: setMonthValue,
    onConfirm: () => close({ value: inputValue.trim(), month: monthValue }),
    onCancel: () => close(null),
  };

  return { openModal, confirm, alertDialog, modalProps };
}

export type DialogModalProps = ReturnType<typeof useDialog>["modalProps"];

export function Modal({
  open,
  title,
  message,
  showInput,
  showMonth,
  inputValue,
  monthValue,
  confirmText,
  cancelText,
  danger,
  onInputChange,
  onMonthChange,
  onConfirm,
  onCancel,
}: DialogModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-xl">
        <div className="text-[15px] font-bold text-[var(--ink)]">{title}</div>
        <div
          className="mt-2 text-[13px] leading-relaxed text-[var(--ink-soft)]"
          dangerouslySetInnerHTML={{ __html: message }}
        />
        {showInput && (
          <div className="mt-3 flex flex-col gap-1">
            <input
              autoFocus
              type="text"
              value={inputValue}
              onChange={(e) => onInputChange(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !showMonth && onConfirm()}
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[13.5px] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]"
              placeholder="Nama site"
            />
          </div>
        )}
        {showMonth && (
          <div className="mt-3 flex flex-col gap-1">
            <label className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
              Bulan Berjalan
            </label>
            <input
              type="month"
              value={monthValue}
              onChange={(e) => onMonthChange(e.target.value)}
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[13.5px] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]"
            />
          </div>
        )}
        <div className="mt-5 flex justify-end gap-2">
          {cancelText !== "" && (
            <button
              onClick={onCancel}
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-[13.5px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-2)]"
            >
              {cancelText || "Batal"}
            </button>
          )}
          <button
            onClick={onConfirm}
            className={
              "rounded-lg px-3.5 py-2 text-[13.5px] font-semibold text-white " +
              (danger ? "bg-[var(--minus)] hover:opacity-90" : "bg-[var(--accent)] hover:opacity-90")
            }
          >
            {confirmText || "OK"}
          </button>
        </div>
      </div>
    </div>
  );
}
