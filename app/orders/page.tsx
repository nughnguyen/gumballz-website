"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bot,
  Coins,
  Gamepad2,
  KeyRound,
  Layers,
  LogIn,
  Package,
  Plus,
  Search,
  TerminalSquare,
  Workflow,
} from "lucide-react";
import { useSession } from "../components/useSession";

const TYPE_LABELS: Record<string, string> = {
  tool: "Tool / Script",
  bot: "Bot (Discord/Telegram)",
  key: "Key bản quyền",
  "game-account": "Tài khoản game",
  coiz: "Nạp Coiz",
  automation: "Automation",
  other: "Khác",
};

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

const STATUSES: { key: OrderStatus | "all"; label: string; pill: string }[] = [
  { key: "all", label: "Tất cả", pill: "" },
  { key: "pending", label: "Chờ xử lý", pill: "bg-amber-100 text-amber-800" },
  { key: "accepted", label: "Đã xác nhận", pill: "bg-[var(--primary-light)] text-[var(--primary)]" },
  { key: "in_progress", label: "Đang làm", pill: "bg-violet-100 text-violet-800" },
  { key: "waiting_payment", label: "Nghiệm thu", pill: "bg-orange-100 text-orange-800" },
  { key: "completed", label: "Hoàn thành", pill: "bg-emerald-100 text-emerald-800" },
  { key: "cancelled", label: "Đã hủy", pill: "bg-rose-100 text-rose-800" },
];

const STATUS_LABEL: Record<OrderStatus, string> = Object.fromEntries(
  STATUSES.filter((s) => s.key !== "all").map((s) => [s.key, s.label]),
) as Record<OrderStatus, string>;
const STATUS_PILL: Record<OrderStatus, string> = Object.fromEntries(
  STATUSES.filter((s) => s.key !== "all").map((s) => [s.key, s.pill]),
) as Record<OrderStatus, string>;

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
  const { loggedIn } = useSession();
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
        <section aria-label="Cần đăng nhập" className="chocode-card mx-auto flex max-w-xl flex-col items-center p-10 text-center sm:p-14">
          <span className="grid size-16 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]">
            <LogIn size={30} />
          </span>
          <h1 className="mt-5 text-2xl font-black text-[var(--foreground)]">Đăng nhập để xem đơn dịch vụ</h1>
          <p className="mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
            Đăng nhập vào tài khoản GumballZ Hub để xem các đơn dịch vụ bạn đã đặt và theo dõi tiến độ xử lý.
          </p>
          <Link href="/login?next=/orders" className="chocode-btn mt-6">Đăng nhập</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 sm:py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-[var(--foreground)]">Đơn của tôi</h1>
          <p className="mt-1 text-sm font-medium text-[var(--muted)]">
            {loaded ? `${requests.length} đơn đã đặt · theo dõi tiến độ xử lý tại đây.` : "Đang tải danh sách đơn…"}
          </p>
        </div>
        <Link href="/orders/new" className="chocode-btn"><Plus size={17} /> Đặt dịch vụ</Link>
      </div>

      <div className="relative mt-5">
        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm kiếm tiêu đề hoặc khách hàng..."
          aria-label="Tìm kiếm đơn hàng"
          className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] pl-11 pr-4 text-sm font-medium text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary-light)]"
        />
      </div>

      <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Lọc theo trạng thái">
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
        <div className="mt-5 space-y-3" aria-label="Đang tải">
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
              ? "Chưa có đơn nào. Bắt đầu bằng cách đặt dịch vụ đầu tiên."
              : query.trim()
                ? "Không tìm thấy đơn nào"
                : "Không có đơn nào ở trạng thái này"}
          </p>
          {requests.length > 0 && (
            <p className="mt-1 text-sm font-medium text-[var(--muted)]">
              {query.trim()
                ? "Thử từ khóa khác hoặc chọn trạng thái khác để xem các đơn còn lại."
                : "Thử chọn trạng thái khác để xem các đơn còn lại."}
            </p>
          )}
          {requests.length === 0 && (
            <Link href="/orders/new" className="chocode-btn mx-auto mt-5 w-fit"><Plus size={17} /> Đặt dịch vụ ngay</Link>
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
                    <p className="mt-0.5 text-sm font-bold text-[var(--muted)]">{TYPE_LABELS[r.type] ?? "Dịch vụ"}</p>
                  </div>
                </div>
                {r.description && <p className="mt-3 line-clamp-2 text-sm leading-6 text-[var(--muted)]">{r.description}</p>}
                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--border-strong)] pt-4 text-sm sm:grid-cols-4">
                  <div><dt className="text-xs font-bold text-[var(--muted)]">Ngân sách</dt><dd className="mt-0.5 font-black text-[var(--foreground)]">{r.budget || "—"}</dd></div>
                  <div><dt className="text-xs font-bold text-[var(--muted)]">Hạn hoàn thành</dt><dd className="mt-0.5 font-black text-[var(--foreground)]">{formatDate(r.deadline)}</dd></div>
                  <div><dt className="text-xs font-bold text-[var(--muted)]">Ngày đặt</dt><dd className="mt-0.5 font-black text-[var(--foreground)]">{formatDate(r.createdAt)}</dd></div>
                  <div><dt className="text-xs font-bold text-[var(--muted)]">Liên hệ</dt><dd className="mt-0.5 font-black text-[var(--foreground)]">{r.phone || "—"}</dd></div>
                </dl>
                {r.files && r.files.length > 0 && (
                  <p className="mt-3 text-xs font-bold text-[var(--muted)]">📎 {r.files.length} file đính kèm: {r.files.join(", ")}</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
