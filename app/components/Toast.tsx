"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { t, useLang } from "./language";

type ToastKind = "success" | "error" | "info";
type ToastItem = { id: number; kind: ToastKind; title: string; message?: string };
type ToastApi = { toast: (title: string, opts?: { kind?: ToastKind; message?: string }) => void };

const ToastContext = createContext<ToastApi>({ toast: () => {} });
export const useToast = () => useContext(ToastContext);

const icons = { success: CheckCircle2, error: XCircle, info: Info } as const;
const colors = {
  success: "text-emerald-400",
  error: "text-rose-400",
  info: "text-[var(--primary)]",
} as const;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const lang = useLang();
  const idRef = useRef(0);

  const toast = useCallback((title: string, opts?: { kind?: ToastKind; message?: string }) => {
    const id = ++idRef.current;
    const kind = opts?.kind ?? "success";
    setItems((prev) => [...prev.slice(-3), { id, kind, title, message: opts?.message }]);
    window.setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 4200);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-[calc(100%-2.5rem)] max-w-sm flex-col gap-2">
        {items.map((item) => {
          const Icon = icons[item.kind];
          return (
            <div key={item.id} role="status" className="toast-in pointer-events-auto flex items-start gap-3 rounded-2xl bg-[var(--surface)] p-4 shadow-[var(--elevation-popover)] ring-1 ring-[var(--card-ring)]">
              <Icon size={20} className={`mt-0.5 shrink-0 ${colors[item.kind]}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[var(--foreground)]">{item.title}</p>
                {item.message && <p className="mt-0.5 text-xs leading-5 text-[var(--muted)]">{item.message}</p>}
              </div>
              <button type="button" aria-label={t(lang, "chrome.common.closeNotification")} onClick={() => setItems((prev) => prev.filter((t) => t.id !== item.id))} className="shrink-0 rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--item-hover)] hover:text-[var(--foreground)]">
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
