"use client";

import { useRef, useState } from "react";
import { CheckCircle2, FileUp, Paperclip, Trash2, X } from "lucide-react";
import { useToast } from "./Toast";
import { t, tf, useLang } from "./language";

// Chuyên mục: state lưu giá trị tiếng Việt (gốc), hiển thị dịch theo ngôn ngữ.
const CATEGORIES: { vi: string; en: string }[] = [
  { vi: "Tool & Script", en: "Tool & Script" },
  { vi: "Key bản quyền", en: "License key" },
  { vi: "Coiz", en: "Coiz" },
  { vi: "Tài khoản game", en: "Game accounts" },
  { vi: "Thảo luận chung", en: "General discussion" },
];
const MAX_FILES = 5;

export default function NewPostDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const lang = useLang();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0].vi);
  const [content, setContent] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  function addFiles(incoming: FileList | File[]) {
    const list = Array.from(incoming);
    const accepted: File[] = [];
    for (const f of list) {
      if (files.length + accepted.length >= MAX_FILES) { toast(t(lang, "chrome.post.maxFiles"), { kind: "error" }); break; }
      accepted.push(f);
    }
    if (accepted.length) setFiles((prev) => [...prev, ...accepted]);
  }

  function submit() {
    if (!title.trim()) { toast(t(lang, "chrome.post.missingTitle"), { kind: "error", message: t(lang, "chrome.post.missingTitleMsg") }); return; }
    if (!content.trim()) { toast(t(lang, "chrome.post.missingContent"), { kind: "error", message: t(lang, "chrome.post.missingContentMsg") }); return; }
    try {
      const saved = JSON.parse(localStorage.getItem("gz-forum-drafts") ?? "[]") as unknown[];
      saved.push({ title, category, content, files: files.map((f) => f.name), createdAt: new Date().toISOString() });
      localStorage.setItem("gz-forum-drafts", JSON.stringify(saved));
    } catch { /* bỏ qua */ }
    setSubmitted(true);
  }

  return (
    <div className="fixed inset-0 z-[100] flex overflow-y-auto bg-black/60 p-4" role="dialog" aria-modal="true" aria-label={t(lang, "chrome.post.title")}>
      <section className="neo-card m-auto w-full max-w-[660px] bg-[var(--surface)] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-[var(--foreground)]">{t(lang, "chrome.post.title")}</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">{t(lang, "chrome.post.subtitle")}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={t(lang, "chrome.common.close")} className="grid size-9 shrink-0 place-items-center rounded-xl border border-[var(--border-strong)] text-[var(--muted)] hover:bg-[var(--button-hover)] hover:text-[var(--foreground)]">
            <X size={18} />
          </button>
        </div>

        {submitted ? (
          <div className="flex flex-col items-center p-8 text-center sm:p-10">
            <span className="grid size-16 place-items-center rounded-2xl bg-emerald-100 text-emerald-600">
              <CheckCircle2 size={32} />
            </span>
            <h3 className="mt-5 text-xl font-black text-[var(--foreground)]">{t(lang, "chrome.post.saved")}</h3>
            <p className="mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
              {tf(lang, "chrome.post.savedDesc", { title })}
            </p>
            <button type="button" onClick={onClose} className="neo-button mt-6 h-11">{t(lang, "chrome.common.dismiss")}</button>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <div>
              <label htmlFor="post-title" className="block text-sm font-black text-[var(--foreground)]">{t(lang, "chrome.post.titleLabel")} <span className="text-red-600">*</span></label>
              <input id="post-title" value={title} onChange={(e) => setTitle(e.target.value)} type="text" placeholder={t(lang, "chrome.post.titlePh")} className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]" />
            </div>
            <div>
              <label htmlFor="post-category" className="block text-sm font-black text-[var(--foreground)]">{t(lang, "chrome.post.categoryLabel")} <span className="text-red-600">*</span></label>
              <select id="post-category" value={category} onChange={(e) => setCategory(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-3 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)]">
                {CATEGORIES.map((c) => <option key={c.vi} value={c.vi}>{c[lang]}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="post-content" className="block text-sm font-black text-[var(--foreground)]">{t(lang, "chrome.post.contentLabel")} <span className="text-red-600">*</span></label>
              <textarea id="post-content" value={content} onChange={(e) => setContent(e.target.value)} rows={6} placeholder={t(lang, "chrome.post.contentPh")} className="mt-2 w-full resize-y rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 py-3 text-sm leading-6 text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]" />
            </div>
            <div>
              <span className="block text-sm font-black text-[var(--foreground)]">{t(lang, "chrome.post.attachLabel")}</span>
              <input ref={fileRef} type="file" multiple accept="image/*,video/*,.pdf,.zip,.rar,.docx" className="hidden" onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} />
              <button type="button" onClick={() => fileRef.current?.click()} className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--background)] px-4 py-6 text-sm font-bold text-[var(--foreground)] transition hover:border-[var(--primary)]">
                <Paperclip size={17} className="text-[var(--primary)]" /> {t(lang, "chrome.post.attachBtn")}
              </button>
              {files.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {files.map((f, i) => (
                    <li key={`${f.name}-${i}`} className="flex items-center gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2.5">
                      <FileUp size={17} className="shrink-0 text-[var(--primary)]" />
                      <span className="min-w-0 flex-1 truncate text-sm font-bold text-[var(--foreground)]">{f.name}</span>
                      <button type="button" aria-label={tf(lang, "chrome.post.removeFile", { name: f.name })} onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))} className="grid size-7 shrink-0 place-items-center rounded-lg text-[var(--muted)] hover:bg-red-50 hover:text-red-600">
                        <Trash2 size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="flex items-center justify-between gap-3 pt-1">
              <button type="button" onClick={onClose} className="neo-button-secondary h-12">{t(lang, "chrome.common.cancel")}</button>
              <button type="button" onClick={submit} className="neo-button h-12 px-6">{t(lang, "chrome.post.submit")}</button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
