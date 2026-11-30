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
  Mail,
  MessageCircle,
  Package,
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
import LoginGate from "../../components/LoginGate";
import { useLang, t, tf, type Lang } from "@/app/components/language";

const SERVICE_TYPES = [
  { key: "tool", labelKey: "orders.typeTool", descKey: "orders.typeToolDesc", icon: TerminalSquare },
  { key: "bot", labelKey: "orders.typeBot", descKey: "orders.typeBotDesc", icon: Bot },
  { key: "key", labelKey: "orders.typeKey", descKey: "orders.typeKeyDesc", icon: KeyRound },
  { key: "game-account", labelKey: "orders.typeGameAccount", descKey: "orders.typeGameAccDesc", icon: Gamepad2 },
  { key: "coiz", labelKey: "orders.typeCoiz", descKey: "orders.typeCoizDesc", icon: Coins },
  { key: "automation", labelKey: "orders.typeAutomation", descKey: "orders.typeAutoDesc", icon: Workflow },
  { key: "other", labelKey: "orders.typeOther", descKey: "orders.typeOtherDesc", icon: Layers },
] as const;

const STEPS = ["orders.stepService", "orders.stepRequest", "orders.stepConfirm"];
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

function formatDate(iso: string, lang: Lang) {
  if (!iso) return t(lang, "orders.notChosen");
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(lang === "en" ? "en-US" : "vi-VN");
}

function formatSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function NewOrderPage() {
  const lang = useLang();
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

  const typeLabel = useMemo(() => {
    const found = SERVICE_TYPES.find((s) => s.key === form.type);
    return found ? t(lang, found.labelKey) : t(lang, "orders.notChosen");
  }, [form.type, lang]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  const addFiles = (incoming: FileList | File[]) => {
    const list = Array.from(incoming);
    const accepted: File[] = [];
    for (const f of list) {
      if (files.length + accepted.length >= MAX_FILES) {
        toast(t(lang, "orders.maxFiles"), { kind: "error" });
        break;
      }
      if (f.size > MAX_FILE_MB * 1024 * 1024) {
        toast(tf(lang, "orders.fileTooBig", { name: f.name }), { kind: "error" });
        continue;
      }
      accepted.push(f);
    }
    if (accepted.length) setFiles((prev) => [...prev, ...accepted]);
  };

  const nextFromStep1 = () => {
    const e: Record<string, string> = {};
    if (!form.type) e.type = t(lang, "orders.errType");
    if (!form.title.trim()) e.title = t(lang, "orders.errTitle");
    setErrors(e);
    if (Object.keys(e).length) return;
    setStep(2);
  };

  const nextFromStep2 = () => {
    const e: Record<string, string> = {};
    if (!form.budget.trim()) e.budget = t(lang, "orders.errBudget");
    if (!form.phone.trim()) e.phone = t(lang, "orders.errPhone");
    setErrors(e);
    if (Object.keys(e).length) return;
    setStep(3);
  };

  const submit = () => {
    if (!agreed) {
      toast(t(lang, "orders.notAgreed"), { kind: "error", message: t(lang, "orders.agreeFirst") });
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
      `${t(lang, "orders.mailRef")} ${submitted.ref}`,
      `${t(lang, "orders.mailType")} ${typeLabel}`,
      `${t(lang, "orders.mailTitle")} ${form.title}`,
      `${t(lang, "orders.mailBudget")} ${form.budget}`,
      `${t(lang, "orders.mailDeadline")} ${formatDate(form.deadline, lang)}`,
      `${t(lang, "orders.mailPhone")} ${form.phone}`,
      `${t(lang, "orders.mailZalo")} ${form.zalo || "—"}`,
      `${t(lang, "orders.mailFacebook")} ${form.facebook || "—"}`,
      `${t(lang, "orders.mailFiles")} ${files.length ? files.map((f) => f.name).join(", ") : t(lang, "orders.mailNone")}`,
      "",
      t(lang, "orders.mailDesc"),
      form.description || "—",
    ].join("\n");
    return `mailto:contact.gumballz@gmail.com?subject=${encodeURIComponent(tf(lang, "orders.mailSubject", { title: form.title }))}&body=${encodeURIComponent(body)}`;
  }, [submitted, typeLabel, form, files, lang]);

  if (!loggedIn) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
        <LoginGate
          icon={Package}
          title={t(lang, "orders.newGateTitle")}
          description={t(lang, "orders.newGateDesc")}
          next="/orders/new"
          benefits={[
            t(lang, "orders.newGateB1"),
            t(lang, "orders.newGateB2"),
            t(lang, "orders.gateB2"),
          ]}
        />
      </main>
    );
  }

  if (submitted) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
        <section aria-label={t(lang, "orders.createdTitle")} className="chocode-card mx-auto flex max-w-2xl flex-col items-center p-10 text-center sm:p-14">
          <span className="grid size-16 place-items-center rounded-2xl bg-emerald-100 text-emerald-600">
            <CheckCircle2 size={32} />
          </span>
          <h1 className="mt-5 text-2xl font-black text-[var(--foreground)]">{t(lang, "orders.createdTitle")}</h1>
          <p className="mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
            {t(lang, "orders.createdDesc")}
          </p>
          <p className="mt-5 rounded-xl bg-[var(--background)] px-4 py-3 text-sm font-black tracking-wider text-[var(--foreground)] ring-1 ring-[var(--border-strong)]">
            {tf(lang, "orders.createdRef", { ref: submitted.ref })}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a href={mailto} className="neo-button">
              <Mail size={17} /> {t(lang, "orders.sendEmail")}
            </a>
            <Link href="/account" className="neo-button-secondary">
              {t(lang, "orders.viewOrders")}
            </Link>
            <Link href="/" className="neo-button-secondary">
              {t(lang, "keys.home")}
            </Link>
          </div>
          <p className="mt-5 text-xs leading-5 text-[var(--muted)]">
            {t(lang, "orders.apiNote")}
          </p>
        </section>
      </main>
    );
  }

  const summaryRows = [
    { label: t(lang, "orders.serviceType"), value: typeLabel },
    { label: t(lang, "orders.projectTitle"), value: form.title.trim() || "—" },
    { label: t(lang, "orders.budgetEst"), value: form.budget.trim() || "—" },
    { label: t(lang, "orders.deadlineLabel"), value: formatDate(form.deadline, lang) },
  ];

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
      <p className="text-sm text-[var(--muted)]">{t(lang, "orders.intro")}</p>

      <div className="mt-4 grid items-start gap-5 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-5">
          <section aria-label={t(lang, "orders.progressAria")} className="chocode-card p-5 sm:p-6">
            <ol className="flex items-center">
              {STEPS.map((stepKey, i) => {
                const label = t(lang, stepKey);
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
                        aria-label={done ? tf(lang, "orders.backToStep", { n, label }) : tf(lang, "orders.stepAria", { n, label })}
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
            <section aria-label={t(lang, "orders.chooseType")} className="chocode-card p-5 sm:p-6">
              <h2 className="text-base font-black text-[var(--foreground)]">{t(lang, "orders.chooseType")}</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={t(lang, "orders.serviceType")}>
                {SERVICE_TYPES.map(({ key, labelKey, descKey, icon: Icon }) => {
                  const label = t(lang, labelKey);
                  const desc = t(lang, descKey);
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
                {t(lang, "orders.projectTitle")}
              </label>
              <input
                id="order-title"
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
                type="text"
                placeholder={t(lang, "orders.titlePh")}
                className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
              />
              {errors.title && <p className="mt-2 text-xs font-bold text-red-600">{errors.title}</p>}

              <label htmlFor="order-desc" className="mt-5 block text-sm font-black text-[var(--foreground)]">
                {t(lang, "orders.details")}
              </label>
              <textarea
                id="order-desc"
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                rows={5}
                placeholder={t(lang, "orders.descPh")}
                className="mt-2 w-full resize-y rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 py-3 text-sm leading-6 text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
              />

              <div className="mt-6 flex justify-end">
                <button type="button" onClick={nextFromStep1} className="neo-button h-12 px-6">
                  {t(lang, "orders.continue")} <ArrowRight size={17} />
                </button>
              </div>
            </section>
          )}

          {step === 2 && (
            <section aria-label={t(lang, "orders.requestInfo")} className="chocode-card p-5 sm:p-6">
              <div className="space-y-5">
                <div>
                  <label htmlFor="order-budget" className="block text-sm font-black text-[var(--foreground)]">
                    {t(lang, "orders.budgetEst")} <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="order-budget"
                    value={form.budget}
                    onChange={(e) => set("budget", e.target.value)}
                    type="text"
                    placeholder={t(lang, "orders.budgetPh")}
                    className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
                  />
                  {errors.budget && <p className="mt-2 text-xs font-bold text-red-600">{errors.budget}</p>}
                </div>

                <div>
                  <label htmlFor="order-deadline" className="block text-sm font-black text-[var(--foreground)]">
                    {t(lang, "orders.deadlineLabel")}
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
                    {t(lang, "orders.phone")} <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="order-phone"
                    value={form.phone}
                    onChange={(e) => set("phone", e.target.value)}
                    type="tel"
                    placeholder={t(lang, "orders.phonePh")}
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
                    placeholder={t(lang, "orders.zaloPh")}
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
                    placeholder={t(lang, "orders.fbPh")}
                    className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
                  />
                </div>

                <div>
                  <span className="block text-sm font-black text-[var(--foreground)]">{t(lang, "orders.attachmentsLabel")}</span>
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
                    <span className="text-sm font-black text-[var(--foreground)]">{t(lang, "orders.dropFiles")}</span>
                    <span className="text-xs leading-5 text-[var(--muted)]">
                      {t(lang, "orders.fileSupport")}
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
                            aria-label={tf(lang, "orders.removeFile", { name: f.name })}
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
                  <ArrowLeft size={17} /> {t(lang, "orders.back")}
                </button>
                <button type="button" onClick={nextFromStep2} className="neo-button h-12 px-6">
                  {t(lang, "orders.continue")} <ArrowRight size={17} />
                </button>
              </div>
            </section>
          )}

          {step === 3 && (
            <section aria-label={t(lang, "orders.confirmInfo")} className="chocode-card p-5 sm:p-6">
              <h2 className="text-base font-black text-[var(--foreground)]">{t(lang, "orders.confirmInfo")}</h2>
              <dl className="mt-4 divide-y divide-[var(--border-strong)]">
                {[
                  { label: t(lang, "orders.serviceType"), value: typeLabel },
                  { label: t(lang, "orders.projectTitle"), value: form.title },
                  { label: t(lang, "orders.budgetEst"), value: form.budget },
                  { label: t(lang, "orders.deadlineLabel"), value: formatDate(form.deadline, lang) },
                  { label: t(lang, "orders.phone"), value: form.phone },
                  { label: t(lang, "orders.attachmentsLabel"), value: files.length ? tf(lang, "orders.fileCount", { n: files.length }) : t(lang, "orders.mailNone") },
                  { label: t(lang, "orders.details"), value: form.description || "—" },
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
                  {t(lang, "orders.agreePrefix")}{" "}
                  <Link href="/terms" className="font-bold text-[var(--primary)] underline underline-offset-2">{t(lang, "orders.terms")}</Link>{" "}
                  {t(lang, "orders.agreeSuffix")}
                </span>
              </label>

              <div className="mt-6 flex items-center justify-between gap-3">
                <button type="button" onClick={() => setStep(2)} className="neo-button-secondary h-12">
                  <ArrowLeft size={17} /> {t(lang, "orders.back")}
                </button>
                <button type="button" onClick={submit} disabled={!agreed} className="neo-button h-12 px-6 disabled:opacity-40">
                  <Send size={17} /> {t(lang, "orders.sendRequest")}
                </button>
              </div>
            </section>
          )}
        </div>

        <aside aria-label={t(lang, "orders.summary")} className="chocode-card sticky top-24 p-5 lg:top-24">
          <h2 className="text-base font-black text-[var(--foreground)]">{t(lang, "orders.summary")}</h2>
          <dl className="mt-4 divide-y divide-[var(--border-strong)]">
            {summaryRows.map((row) => (
              <div key={row.label} className="py-3 first:pt-0 last:pb-0">
                <dt className="text-xs text-[var(--muted)]">{row.label}</dt>
                <dd className="mt-1 break-words text-sm font-black text-[var(--foreground)]">{row.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 flex items-center gap-2 rounded-xl bg-[var(--primary-light)] px-3.5 py-3 text-xs font-bold text-[var(--primary)]">
            <ShieldCheck size={16} className="shrink-0" /> {t(lang, "orders.responseTime")}
          </p>
        </aside>
      </div>

      <section aria-label={t(lang, "orders.contactChannels")} className="chocode-card mt-5 p-5 sm:p-6">
        <p className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[var(--foreground)]">
          <span className="size-2 rounded-full bg-emerald-500" /> {t(lang, "orders.contactChannels")}
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <a href="mailto:contact.gumballz@gmail.com" className="flex items-center gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 transition hover:border-[var(--primary)]">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]">
              <Mail size={20} />
            </span>
            <span className="min-w-0">
              <span className="block text-xs text-[var(--muted)]">{t(lang, "orders.supportEmail")}</span>
              <span className="block truncate text-sm font-black text-[var(--foreground)]">contact.gumballz@gmail.com</span>
            </span>
            <ChevronRight size={17} className="ml-auto shrink-0 text-[var(--muted)]" />
          </a>
          <Link href="/contact" className="flex items-center gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 transition hover:border-[var(--primary)]">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]">
              <MessageCircle size={20} />
            </span>
            <span className="min-w-0">
              <span className="block text-xs text-[var(--muted)]">{t(lang, "orders.contactPage")}</span>
              <span className="block truncate text-sm font-black text-[var(--foreground)]">Liên hệ GumballZ</span>
            </span>
            <ChevronRight size={17} className="ml-auto shrink-0 text-[var(--muted)]" />
          </Link>
          <Link href="/docs" className="flex items-center gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 transition hover:border-[var(--primary)]">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]">
              <BookOpen size={20} />
            </span>
            <span className="min-w-0">
              <span className="block text-xs text-[var(--muted)]">{t(lang, "orders.docs")}</span>
              <span className="block truncate text-sm font-black text-[var(--foreground)]">{t(lang, "orders.viewDocs")}</span>
            </span>
            <ChevronRight size={17} className="ml-auto shrink-0 text-[var(--muted)]" />
          </Link>
        </div>
      </section>
    </main>
  );
}
