"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  ChevronRight,
  Coins,
  FileUp,
  Gamepad2,
  KeyRound,
  Layers,
  LogIn,
  Mail,
  MessageCircle,
  Send,
  ShieldCheck,
  TerminalSquare,
  Trash2,
  UploadCloud,
  Workflow,
  X,
} from "lucide-react";
import { useSession } from "../../components/useSession";
import { useToast } from "../../components/Toast";

const SERVICE_TYPES = [
  { key: "tool", label: "Tool / Script", desc: "Công cụ tự động hóa, script", icon: TerminalSquare },
  { key: "bot", label: "Bot (Discord/Telegram)", desc: "Bot Discord, Telegram", icon: Bot },
  { key: "key", label: "Key bản quyền", desc: "Key & mã kích hoạt", icon: KeyRound },
  { key: "game-account", label: "Tài khoản game", desc: "Acc game theo yêu cầu", icon: Gamepad2 },
  { key: "coiz", label: "Nạp Coiz", desc: "Coiz Discord / xu Minecraft", icon: Coins },
  { key: "automation", label: "Automation", desc: "Tự động hóa quy trình", icon: Workflow },
  { key: "other", label: "Khác", desc: "Dự án khác, liên hệ trao đổi", icon: Layers },
] as const;

const STEPS = ["Dịch vụ", "Yêu cầu", "Xác nhận"];
const MAX_FILES = 5;
const MAX_FILE_MB = 50;
const ACCEPT = ".png,.jpg,.jpeg,.pdf,.zip,.rar,.docx";

type FormState = {
  type: string;
  title: string;
  description: string;
  budget: string;
  deadline: string;
  phone: string;
  zalo: string;
  facebook: string;
};

const EMPTY_FORM: FormState = {
  type: "",
  title: "",
  description: "",
  budget: "",
  deadline: "",
  phone: "",
  zalo: "",
  facebook: "",
};

function formatDate(iso: string) {
  if (!iso) return "Chưa chọn";
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("vi-VN");
}

function formatSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function NewOrderPage() {
  const { loggedIn, email } = useSession();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [files, setFiles] = useState<File[]>([]);
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<{ ref: string } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const typeLabel = useMemo(
    () => SERVICE_TYPES.find((t) => t.key === form.type)?.label ?? "Chưa chọn",
    [form.type],
  );

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  const addFiles = (incoming: FileList | File[]) => {
    const list = Array.from(incoming);
    const accepted: File[] = [];
    for (const f of list) {
      if (files.length + accepted.length >= MAX_FILES) {
        toast("Tối đa 5 file đính kèm", { kind: "error" });
        break;
      }
      if (f.size > MAX_FILE_MB * 1024 * 1024) {
        toast(`File ${f.name} vượt quá 50MB`, { kind: "error" });
        continue;
      }
      accepted.push(f);
    }
    if (accepted.length) setFiles((prev) => [...prev, ...accepted]);
  };

  const nextFromStep1 = () => {
    const e: Record<string, string> = {};
    if (!form.type) e.type = "Vui lòng chọn loại dịch vụ.";
    if (!form.title.trim()) e.title = "Vui lòng nhập tiêu đề dự án.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setStep(2);
  };

  const nextFromStep2 = () => {
    const e: Record<string, string> = {};
    if (!form.budget.trim()) e.budget = "Vui lòng nhập ngân sách dự kiến.";
    if (!form.phone.trim()) e.phone = "Vui lòng nhập số điện thoại liên lạc.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setStep(3);
  };

  const submit = () => {
    if (!agreed) {
      toast("Chưa đồng ý điều khoản", { kind: "error", message: "Vui lòng tick đồng ý với điều khoản dịch vụ trước khi gửi." });
      return;
    }
    const ref = `GZ-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    try {
      const saved = JSON.parse(localStorage.getItem("gz-service-requests") ?? "[]") as unknown[];
      saved.push({ ref, ...form, files: files.map((f) => f.name), email, createdAt: new Date().toISOString() });
      localStorage.setItem("gz-service-requests", JSON.stringify(saved));
    } catch { /* lưu local thất bại thì vẫn hiện màn hình xác nhận */ }
    setSubmitted({ ref });
  };

  const mailto = useMemo(() => {
    if (!submitted) return "";
    const body = [
      `Mã yêu cầu: ${submitted.ref}`,
      `Loại dịch vụ: ${typeLabel}`,
      `Tiêu đề dự án: ${form.title}`,
      `Ngân sách ước tính: ${form.budget}`,
      `Hạn hoàn thành mong muốn: ${formatDate(form.deadline)}`,
      `Số điện thoại: ${form.phone}`,
      `Zalo: ${form.zalo || "—"}`,
      `Facebook: ${form.facebook || "—"}`,
      `Tài liệu đính kèm: ${files.length ? files.map((f) => f.name).join(", ") : "Không có"}`,
      "",
      "Mô tả chi tiết:",
      form.description || "—",
    ].join("\n");
    return `mailto:contact.gumballz@gmail.com?subject=${encodeURIComponent(`Đặt dịch vụ: ${form.title}`)}&body=${encodeURIComponent(body)}`;
  }, [submitted, typeLabel, form, files]);

  if (!loggedIn) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
        <section aria-label="Cần đăng nhập" className="chocode-card mx-auto flex max-w-xl flex-col items-center p-10 text-center sm:p-14">
          <span className="grid size-16 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]">
            <LogIn size={30} />
          </span>
          <h1 className="mt-5 text-2xl font-black text-[var(--foreground)]">Đăng nhập để đặt dịch vụ</h1>
          <p className="mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
            Đăng nhập vào tài khoản GumballZ Hub để gửi yêu cầu đặt dịch vụ và theo dõi tiến độ xử lý.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/login?next=/orders/new" className="neo-button">
              <LogIn size={17} /> Đăng nhập
            </Link>
            <Link href="/contact" className="neo-button-secondary">
              <MessageCircle size={17} /> Liên hệ hỗ trợ
            </Link>
          </div>
        </section>
      </main>
    );
  }

  if (submitted) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
        <section aria-label="Yêu cầu đã được tạo" className="chocode-card mx-auto flex max-w-2xl flex-col items-center p-10 text-center sm:p-14">
          <span className="grid size-16 place-items-center rounded-2xl bg-emerald-100 text-emerald-600">
            <CheckCircle2 size={32} />
          </span>
          <h1 className="mt-5 text-2xl font-black text-[var(--foreground)]">Yêu cầu đã được tạo</h1>
          <p className="mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
            Yêu cầu đặt dịch vụ của bạn đã được lưu trên thiết bị này. Gửi qua email hỗ trợ để đội ngũ GumballZ
            tiếp nhận và phản hồi.
          </p>
          <p className="mt-5 rounded-xl bg-[var(--background)] px-4 py-3 text-sm font-black tracking-wider text-[var(--foreground)] ring-1 ring-[var(--border-strong)]">
            Mã yêu cầu: {submitted.ref}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a href={mailto} className="neo-button">
              <Mail size={17} /> Gửi qua email hỗ trợ
            </a>
            <Link href="/account" className="neo-button-secondary">
              Xem đơn dịch vụ
            </Link>
            <Link href="/" className="neo-button-secondary">
              Về trang chủ
            </Link>
          </div>
          <p className="mt-5 text-xs leading-5 text-[var(--muted)]">
            Gửi yêu cầu qua API sẽ khả dụng sau khi backend đặt dịch vụ hoàn thiện — hiện yêu cầu được lưu tạm trên
            thiết bị của bạn.
          </p>
        </section>
      </main>
    );
  }

  const summaryRows = [
    { label: "Loại dịch vụ", value: typeLabel },
    { label: "Tiêu đề dự án", value: form.title.trim() || "—" },
    { label: "Ngân sách ước tính", value: form.budget.trim() || "—" },
    { label: "Hạn hoàn thành mong muốn", value: formatDate(form.deadline) },
  ];

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
      <p className="text-sm text-[var(--muted)]">Điền thông tin yêu cầu bên dưới để bắt đầu dự án mới.</p>

      <div className="mt-4 grid items-start gap-5 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-5">
          <section aria-label="Tiến độ đặt dịch vụ" className="chocode-card p-5 sm:p-6">
            <ol className="flex items-center">
              {STEPS.map((label, i) => {
                const n = i + 1;
                const done = n < step;
                const current = n === step;
                return (
                  <li key={label} className={`flex items-center ${i < STEPS.length - 1 ? "flex-1" : ""}`}>
                    <div className="flex flex-col items-center gap-2">
                      <button
                        type="button"
                        disabled={!done}
                        onClick={() => done && setStep(n)}
                        aria-label={done ? `Quay lại bước ${n}: ${label}` : `Bước ${n}: ${label}`}
                        aria-current={current ? "step" : undefined}
                        className={`grid size-10 place-items-center rounded-full border-2 text-sm font-black transition ${
                          done
                            ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                            : current
                              ? "border-[var(--primary)] bg-[var(--surface)] text-[var(--primary)]"
                              : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--muted)]"
                        }`}
                      >
                        {done ? <Check size={18} /> : n}
                      </button>
                      <span className={`whitespace-nowrap text-xs font-bold ${current ? "text-[var(--primary)]" : "text-[var(--muted)]"}`}>
                        {label}
                      </span>
                    </div>
                    {i < STEPS.length - 1 && (
                      <div className={`mx-3 mb-6 h-0.5 flex-1 rounded ${n < step ? "bg-[var(--primary)]" : "bg-[var(--border-strong)]"}`} />
                    )}
                  </li>
                );
              })}
            </ol>
          </section>

          {step === 1 && (
            <section aria-label="Chọn loại dịch vụ" className="chocode-card p-5 sm:p-6">
              <h2 className="text-base font-black text-[var(--foreground)]">Chọn loại dịch vụ</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Loại dịch vụ">
                {SERVICE_TYPES.map(({ key, label, desc, icon: Icon }) => {
                  const selected = form.type === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => set("type", key)}
                      className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition ${
                        selected
                          ? "border-[var(--primary)] bg-[var(--primary-light)]"
                          : "border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--primary)]"
                      }`}
                    >
                      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${selected ? "bg-[var(--primary)] text-white" : "bg-[var(--background)] text-[var(--primary)]"}`}>
                        <Icon size={21} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-black text-[var(--foreground)]">{label}</span>
                        <span className="mt-0.5 block truncate text-xs text-[var(--muted)]">{desc}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              {errors.type && <p className="mt-2 text-xs font-bold text-red-600">{errors.type}</p>}

              <label htmlFor="order-title" className="mt-6 block text-sm font-black text-[var(--foreground)]">
                Tiêu đề dự án
              </label>
              <input
                id="order-title"
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
                type="text"
                placeholder="Ví dụ: Bot Discord quản lý đơn hàng cho shop"
                className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
              />
              {errors.title && <p className="mt-2 text-xs font-bold text-red-600">{errors.title}</p>}

              <label htmlFor="order-desc" className="mt-5 block text-sm font-black text-[var(--foreground)]">
                Mô tả chi tiết
              </label>
              <textarea
                id="order-desc"
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                rows={5}
                placeholder="Mô tả rõ bạn cần gì: tính năng, nền tảng, ví dụ tham khảo…"
                className="mt-2 w-full resize-y rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 py-3 text-sm leading-6 text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
              />

              <div className="mt-6 flex justify-end">
                <button type="button" onClick={nextFromStep1} className="neo-button h-12 px-6">
                  Tiếp tục <ArrowRight size={17} />
                </button>
              </div>
            </section>
          )}

          {step === 2 && (
            <section aria-label="Thông tin yêu cầu" className="chocode-card p-5 sm:p-6">
              <div className="space-y-5">
                <div>
                  <label htmlFor="order-budget" className="block text-sm font-black text-[var(--foreground)]">
                    Ngân sách dự kiến <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="order-budget"
                    value={form.budget}
                    onChange={(e) => set("budget", e.target.value)}
                    type="text"
                    placeholder="Ví dụ: 500k, 2-5tr..."
                    className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
                  />
                  {errors.budget && <p className="mt-2 text-xs font-bold text-red-600">{errors.budget}</p>}
                </div>

                <div>
                  <label htmlFor="order-deadline" className="block text-sm font-black text-[var(--foreground)]">
                    Hạn hoàn thành mong muốn
                  </label>
                  <input
                    id="order-deadline"
                    value={form.deadline}
                    onChange={(e) => set("deadline", e.target.value)}
                    type="date"
                    className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)]"
                  />
                </div>

                <div>
                  <label htmlFor="order-phone" className="block text-sm font-black text-[var(--foreground)]">
                    Số điện thoại <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="order-phone"
                    value={form.phone}
                    onChange={(e) => set("phone", e.target.value)}
                    type="tel"
                    placeholder="Nhập số điện thoại liên lạc..."
                    className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
                  />
                  {errors.phone && <p className="mt-2 text-xs font-bold text-red-600">{errors.phone}</p>}
                </div>

                <div>
                  <label htmlFor="order-zalo" className="block text-sm font-black text-[var(--foreground)]">
                    Zalo
                  </label>
                  <input
                    id="order-zalo"
                    value={form.zalo}
                    onChange={(e) => set("zalo", e.target.value)}
                    type="text"
                    placeholder="Nhập link Zalo hoặc SĐT Zalo..."
                    className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
                  />
                </div>

                <div>
                  <label htmlFor="order-facebook" className="block text-sm font-black text-[var(--foreground)]">
                    Facebook Link
                  </label>
                  <input
                    id="order-facebook"
                    value={form.facebook}
                    onChange={(e) => set("facebook", e.target.value)}
                    type="text"
                    placeholder="Nhập link trang cá nhân Facebook..."
                    className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
                  />
                </div>

                <div>
                  <span className="block text-sm font-black text-[var(--foreground)]">Tài liệu đính kèm</span>
                  <input
                    ref={fileRef}
                    type="file"
                    multiple
                    accept={ACCEPT}
                    className="hidden"
                    onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => { e.preventDefault(); setDragOver(false); if (e.dataTransfer.files) addFiles(e.dataTransfer.files); }}
                    className={`mt-2 flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition ${
                      dragOver ? "border-[var(--primary)] bg-[var(--primary-light)]" : "border-[var(--border-strong)] bg-[var(--background)] hover:border-[var(--primary)]"
                    }`}
                  >
                    <span className="grid size-12 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]">
                      <UploadCloud size={24} />
                    </span>
                    <span className="text-sm font-black text-[var(--foreground)]">Kéo thả file vào đây hoặc click để chọn</span>
                    <span className="text-xs leading-5 text-[var(--muted)]">
                      Hỗ trợ ảnh, PDF, ZIP, RAR, DOCX. Tối đa 50MB/file, tối đa 5 files.
                    </span>
                  </button>
                  {files.length > 0 && (
                    <ul className="mt-3 space-y-2">
                      {files.map((f, i) => (
                        <li key={`${f.name}-${i}`} className="flex items-center gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2.5">
                          <FileUp size={17} className="shrink-0 text-[var(--primary)]" />
                          <span className="min-w-0 flex-1 truncate text-sm font-bold text-[var(--foreground)]">{f.name}</span>
                          <span className="shrink-0 text-xs text-[var(--muted)]">{formatSize(f.size)}</span>
                          <button
                            type="button"
                            aria-label={`Xóa file ${f.name}`}
                            onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                            className="grid size-7 shrink-0 place-items-center rounded-lg text-[var(--muted)] hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={15} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between gap-3">
                <button type="button" onClick={() => setStep(1)} className="neo-button-secondary h-12">
                  <ArrowLeft size={17} /> Quay lại
                </button>
                <button type="button" onClick={nextFromStep2} className="neo-button h-12 px-6">
                  Tiếp tục <ArrowRight size={17} />
                </button>
              </div>
            </section>
          )}

          {step === 3 && (
            <section aria-label="Xác nhận thông tin" className="chocode-card p-5 sm:p-6">
              <h2 className="text-base font-black text-[var(--foreground)]">Xác nhận thông tin</h2>
              <dl className="mt-4 divide-y divide-[var(--border-strong)]">
                {[
                  { label: "Loại dịch vụ", value: typeLabel },
                  { label: "Tiêu đề dự án", value: form.title },
                  { label: "Ngân sách ước tính", value: form.budget },
                  { label: "Hạn hoàn thành mong muốn", value: formatDate(form.deadline) },
                  { label: "Số điện thoại", value: form.phone },
                  { label: "Tài liệu đính kèm", value: files.length ? `${files.length} file(s)` : "Không có" },
                  { label: "Mô tả chi tiết", value: form.description || "—" },
                ].map((row) => (
                  <div key={row.label} className="grid gap-1 py-3.5 first:pt-0 sm:grid-cols-[200px_1fr] sm:gap-4">
                    <dt className="text-sm text-[var(--muted)]">{row.label}</dt>
                    <dd className="break-words text-sm font-bold text-[var(--foreground)]">{row.value}</dd>
                  </div>
                ))}
              </dl>

              <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm leading-6 text-[var(--foreground)]">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-1 size-4 shrink-0 accent-[var(--primary)]"
                />
                <span>
                  Tôi đồng ý với <Link href="/terms" className="font-bold text-[var(--primary)] underline underline-offset-2">điều khoản dịch vụ</Link> và
                  xác nhận thông tin đã nhập chính xác.
                </span>
              </label>

              <div className="mt-6 flex items-center justify-between gap-3">
                <button type="button" onClick={() => setStep(2)} className="neo-button-secondary h-12">
                  <ArrowLeft size={17} /> Quay lại
                </button>
                <button type="button" onClick={submit} disabled={!agreed} className="neo-button h-12 px-6 disabled:opacity-40">
                  <Send size={17} /> Gửi yêu cầu
                </button>
              </div>
            </section>
          )}
        </div>

        <aside aria-label="Tóm tắt yêu cầu" className="chocode-card sticky top-24 p-5 lg:top-24">
          <h2 className="text-base font-black text-[var(--foreground)]">Tóm tắt yêu cầu</h2>
          <dl className="mt-4 divide-y divide-[var(--border-strong)]">
            {summaryRows.map((row) => (
              <div key={row.label} className="py-3 first:pt-0 last:pb-0">
                <dt className="text-xs text-[var(--muted)]">{row.label}</dt>
                <dd className="mt-1 break-words text-sm font-black text-[var(--foreground)]">{row.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 flex items-center gap-2 rounded-xl bg-[var(--primary-light)] px-3.5 py-3 text-xs font-bold text-[var(--primary)]">
            <ShieldCheck size={16} className="shrink-0" /> Thời gian phản hồi: trong 24h
          </p>
        </aside>
      </div>

      <section aria-label="Kênh liên hệ và hỗ trợ" className="chocode-card mt-5 p-5 sm:p-6">
        <p className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[var(--foreground)]">
          <span className="size-2 rounded-full bg-emerald-500" /> Kênh liên hệ &amp; hỗ trợ kỹ thuật trực tiếp
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <a href="mailto:contact.gumballz@gmail.com" className="flex items-center gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 transition hover:border-[var(--primary)]">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]">
              <Mail size={20} />
            </span>
            <span className="min-w-0">
              <span className="block text-xs text-[var(--muted)]">Email hỗ trợ</span>
              <span className="block truncate text-sm font-black text-[var(--foreground)]">contact.gumballz@gmail.com</span>
            </span>
            <ChevronRight size={17} className="ml-auto shrink-0 text-[var(--muted)]" />
          </a>
          <Link href="/contact" className="flex items-center gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 transition hover:border-[var(--primary)]">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]">
              <MessageCircle size={20} />
            </span>
            <span className="min-w-0">
              <span className="block text-xs text-[var(--muted)]">Trang liên hệ</span>
              <span className="block truncate text-sm font-black text-[var(--foreground)]">Liên hệ GumballZ</span>
            </span>
            <ChevronRight size={17} className="ml-auto shrink-0 text-[var(--muted)]" />
          </Link>
          <Link href="/docs" className="flex items-center gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 transition hover:border-[var(--primary)]">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]">
              <BookOpen size={20} />
            </span>
            <span className="min-w-0">
              <span className="block text-xs text-[var(--muted)]">Tài liệu hướng dẫn</span>
              <span className="block truncate text-sm font-black text-[var(--foreground)]">Xem hướng dẫn</span>
            </span>
            <ChevronRight size={17} className="ml-auto shrink-0 text-[var(--muted)]" />
          </Link>
        </div>
      </section>
    </main>
  );
}
