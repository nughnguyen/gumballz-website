"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bot,
  Coins,
  Gamepad2,
  KeyRound,
  Layers,
  Package,
  Plus,
  Search,
  TerminalSquare,
  Workflow,
} from "lucide-react";
import { useSession } from "../components/useSession";
import LoginGate from "../components/LoginGate";
import { useLang, t, tf, type Lang } from "@/app/components/language";

function typeLabel(lang: Lang, type?: string): string {
  const map: Record<string, string> = {
    tool: "Tool / Script",
    bot: "Bot (Discord/Telegram)",
    key: t(lang, "orders.typeKey"),
    "game-account": t(lang, "orders.typeGameAccount"),
    coiz: t(lang, "orders.typeCoiz"),
    automation: "Automation",
    other: t(lang, "orders.typeOther"),
  };
  return map[type || ""] || t(lang, "orders.serviceFallback");
}

const TYPE_ICONS: Record<string, React.ComponentType<{ size?: number | string; className?: string }>> = {
  tool: TerminalSquare,
  bot: Bot,
  key: KeyRound,
  "game-account": Gamepad2,
  coiz: Coins,
  automation: Workflow,
  other: Layers,
};

type OrderStatus = "pending" | "accepted" | "in_progress" | "waiting_payment" | "completed" | "cancelled";

function statusList(lang: Lang): { key: OrderStatus | "all"; label: string; pill: string }[] {
  return [
    { key: "all", label: t(lang, "orders.statusAll"), pill: "" },
    { key: "pending", label: t(lang, "orders.statusPending"), pill: "bg-amber-100 text-amber-800" },
    { key: "accepted", label: t(lang, "orders.statusAccepted"), pill: "bg-[var(--primary-light)] text-[var(--primary)]" },
    { key: "in_progress", label: t(lang, "orders.statusInProgress"), pill: "bg-violet-100 text-violet-800" },
    { key: "waiting_payment", label: t(lang, "orders.statusWaitingPayment"), pill: "bg-orange-100 text-orange-800" },
    { key: "completed", label: t(lang, "orders.statusCompleted"), pill: "bg-emerald-100 text-emerald-800" },
    { key: "cancelled", label: t(lang, "orders.statusCancelled"), pill: "bg-rose-100 text-rose-800" },
  ];
}

type ServiceRequest = {
  ref: string;
  type: string;
  title: string;
  description?: string;
  budget?: string;
  deadline?: string;
  phone?: string;
  zalo?: string;
  facebook?: string;
  files?: string[];
  email?: string;
  createdAt?: string;
  status?: OrderStatus;
};

function formatDate(iso?: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("vi-VN");
}

// So khớp tìm kiếm không phân biệt hoa/thường và dấu tiếng Việt.
function norm(s?: string) {
  return (s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

export default function OrdersPage() {
  const lang = useLang();
  const { loggedIn } = useSession();
  const STATUSES = statusList(lang);
  const STATUS_LABEL: Record<OrderStatus, string> = Object.fromEntries(
    STATUSES.filter((s) => s.key !== "all").map((s) => [s.key, s.label]),
  ) as Record<OrderStatus, string>;
  const STATUS_PILL: Record<OrderStatus, string> = Object.fromEntries(
    STATUSES.filter((s) => s.key !== "all").map((s) => [s.key, s.pill]),
  ) as Record<OrderStatus, string>;
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState<OrderStatus | "all">("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("gz-service-requests") ?? "[]") as ServiceRequest[];
      setRequests(Array.isArray(saved) ? saved.slice().reverse() : []);
    } catch { /* ignore */ }
    setLoaded(true);
  }, []);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: requests.length };
    for (const r of requests) c[r.status ?? "pending"] = (c[r.status ?? "pending"] ?? 0) + 1;
    return c;
  }, [requests]);

  const visible = useMemo(() => {
    const q = norm(query.trim());
    let list = filter === "all" ? requests : requests.filter((r) => (r.status ?? "pending") === filter);
    // Dữ liệu đơn không có field "khách hàng" riêng; khách hàng được nhận diện
    // qua các field liên hệ đã lưu (email / điện thoại / Zalo / Facebook).
    if (q) {
      list = list.filter((r) =>
        [r.title, r.email, r.phone, r.zalo, r.facebook].some((v) => norm(v).includes(q)),
      );
    }
    return list;
  }, [requests, filter, query]);

  if (!loggedIn) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 sm:py-6">
        <LoginGate
          icon={Package}
          title={t(lang, "orders.gateTitle")}
          description={t(lang, "orders.gateDesc")}
          next="/orders"
          benefits={[t(lang, "orders.gateB1"), t(lang, "orders.gateB2")]}
        />
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 sm:py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-[var(--foreground)]">{t(lang, "orders.myOrders")}</h1>
          <p className="mt-1 text-sm font-medium text-[var(--muted)]">
            {loaded ? tf(lang, "orders.count", { n: requests.length }) : t(lang, "orders.loadingList")}
          </p>
        </div>
        <Link href="/orders/new" className="chocode-btn"><Plus size={17} /> {t(lang, "orders.placeOrder")}</Link>
      </div>

      <div className="relative mt-5">
        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t(lang, "orders.searchPh")}
          aria-label={t(lang, "orders.searchAria")}
          className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] pl-11 pr-4 text-sm font-medium text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary-light)]"
        />
      </div>

      <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label={t(lang, "orders.filterByStatus")}>
        {STATUSES.map((s) => (
          <button
            key={s.key}
            type="button"
            role="tab"
            aria-selected={filter === s.key}
            onClick={() => setFilter(s.key)}
            className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition ${
              filter === s.key
                ? "bg-[var(--primary)] text-white shadow-[var(--elevation-card)]"
                : "border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--button-hover)]"
            }`}
          >
            {s.label}
            <span className={`text-xs font-black ${filter === s.key ? "text-white/80" : "text-[var(--muted)]"}`}>{counts[s.key] ?? 0}</span>
          </button>
        ))}
      </div>

      {!loaded ? (
        <div className="mt-5 space-y-3" aria-label={t(lang, "orders.loading")}>
          {[0, 1].map((i) => (
            <div key={i} className="animate-pulse rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5">
              <div className="h-5 w-40 rounded bg-[var(--background)]" />
              <div className="mt-3 h-4 w-3/4 rounded bg-[var(--background)]" />
            </div>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <section className="mt-5 rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-10 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]"><Package size={26} /></span>
          <p className="mt-4 text-lg font-black text-[var(--foreground)]">
            {requests.length === 0
              ? t(lang, "orders.noOrders")
              : query.trim()
                ? t(lang, "orders.noMatch")
                : t(lang, "orders.noStatusOrders")}
          </p>
          {requests.length > 0 && (
            <p className="mt-1 text-sm font-medium text-[var(--muted)]">
              {query.trim()
                ? t(lang, "orders.tryOther")
                : t(lang, "orders.tryOtherStatus")}
            </p>
          )}
          {requests.length === 0 && (
            <Link href="/orders/new" className="chocode-btn mx-auto mt-5 w-fit"><Plus size={17} /> {t(lang, "orders.placeNow")}</Link>
          )}
        </section>
      ) : (
        <ul className="mt-5 space-y-3">
          {visible.map((r) => {
            const status = r.status ?? "pending";
            const Icon = TYPE_ICONS[r.type] ?? Layers;
            return (
              <li key={r.ref} className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-[var(--elevation-card)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-sm font-black text-[var(--primary)]">{r.ref}</p>
                  <span className={`rounded-full px-3 py-1 text-xs font-black ${STATUS_PILL[status]}`}>{STATUS_LABEL[status]}</span>
                </div>
                <div className="mt-3 flex items-start gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]"><Icon size={20} /></span>
                  <div className="min-w-0">
                    <h2 className="break-words text-lg font-black text-[var(--foreground)]">{r.title}</h2>
                    <p className="mt-0.5 text-sm font-bold text-[var(--muted)]">{typeLabel(lang, r.type)}</p>
                  </div>
                </div>
                {r.description && <p className="mt-3 line-clamp-2 text-sm leading-6 text-[var(--muted)]">{r.description}</p>}
                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--border-strong)] pt-4 text-sm sm:grid-cols-4">
                  <div><dt className="text-xs font-bold text-[var(--muted)]">{t(lang, "orders.budget")}</dt><dd className="mt-0.5 font-black text-[var(--foreground)]">{r.budget || "—"}</dd></div>
                  <div><dt className="text-xs font-bold text-[var(--muted)]">{t(lang, "orders.deadline")}</dt><dd className="mt-0.5 font-black text-[var(--foreground)]">{formatDate(r.deadline)}</dd></div>
                  <div><dt className="text-xs font-bold text-[var(--muted)]">{t(lang, "orders.orderDate")}</dt><dd className="mt-0.5 font-black text-[var(--foreground)]">{formatDate(r.createdAt)}</dd></div>
                  <div><dt className="text-xs font-bold text-[var(--muted)]">{t(lang, "orders.contact")}</dt><dd className="mt-0.5 font-black text-[var(--foreground)]">{r.phone || "—"}</dd></div>
                </dl>
                {r.files && r.files.length > 0 && (
                  <p className="mt-3 text-xs font-bold text-[var(--muted)]">📎 {tf(lang, "orders.attachments", { n: r.files.length, files: r.files.join(", ") })}</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
