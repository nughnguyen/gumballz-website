"use client";

import { useRef, useState } from "react";
import { CheckCircle2, FileUp, Paperclip, Trash2, X } from "lucide-react";
import { useToast } from "./Toast";

const CATEGORIES = ["Tool & Script", "Key bản quyền", "Coiz", "Tài khoản game", "Thảo luận chung"];
const MAX_FILES = 5;

export default function NewPostDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [content, setContent] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  function addFiles(incoming: FileList | File[]) {
    const list = Array.from(incoming);
    const accepted: File[] = [];
    for (const f of list) {
      if (files.length + accepted.length >= MAX_FILES) { toast("Tối đa 5 tệp đính kèm", { kind: "error" }); break; }
      accepted.push(f);
    }
    if (accepted.length) setFiles((prev) => [...prev, ...accepted]);
  }

  function submit() {
    if (!title.trim()) { toast("Thiếu tiêu đề", { kind: "error", message: "Vui lòng nhập tiêu đề bài viết." }); return; }
    if (!content.trim()) { toast("Thiếu nội dung", { kind: "error", message: "Vui lòng nhập nội dung bài viết." }); return; }
    try {
      const saved = JSON.parse(localStorage.getItem("gz-forum-drafts") ?? "[]") as unknown[];
      saved.push({ title, category, content, files: files.map((f) => f.name), createdAt: new Date().toISOString() });
      localStorage.setItem("gz-forum-drafts", JSON.stringify(saved));
    } catch { /* bỏ qua */ }
    setSubmitted(true);
  }

  return (
    <div className="fixed inset-0 z-[100] flex overflow-y-auto bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Đăng bài viết mới">
      <section className="neo-card m-auto w-full max-w-[660px] bg-[var(--surface)] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-[var(--foreground)]">Đăng bài viết mới</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">Chia sẻ kinh nghiệm, hỏi đáp và thảo luận cùng cộng đồng GumballZ.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="grid size-9 shrink-0 place-items-center rounded-xl border border-[var(--border-strong)] text-[var(--muted)] hover:bg-[var(--button-hover)] hover:text-[var(--foreground)]">
            <X size={18} />
          </button>
        </div>

        {submitted ? (
          <div className="flex flex-col items-center p-8 text-center sm:p-10">
            <span className="grid size-16 place-items-center rounded-2xl bg-emerald-100 text-emerald-600">
              <CheckCircle2 size={32} />
            </span>
            <h3 className="mt-5 text-xl font-black text-[var(--foreground)]">Đã lưu bài viết</h3>
            <p className="mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
              Bài viết “{title}” đã được lưu trên thiết bị này. Diễn đàn sẽ mở đăng bài sau khi tính năng hoàn thiện.
            </p>
            <button type="button" onClick={onClose} className="neo-button mt-6 h-11">Đóng lại</button>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <div>
              <label htmlFor="post-title" className="block text-sm font-black text-[var(--foreground)]">Tiêu đề <span className="text-red-600">*</span></label>
              <input id="post-title" value={title} onChange={(e) => setTitle(e.target.value)} type="text" placeholder="Nhập tiêu đề bài viết…" className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]" />
            </div>
            <div>
              <label htmlFor="post-category" className="block text-sm font-black text-[var(--foreground)]">Chuyên mục <span className="text-red-600">*</span></label>
              <select id="post-category" value={category} onChange={(e) => setCategory(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-3 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)]">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="post-content" className="block text-sm font-black text-[var(--foreground)]">Nội dung <span className="text-red-600">*</span></label>
              <textarea id="post-content" value={content} onChange={(e) => setContent(e.target.value)} rows={6} placeholder="Viết nội dung bài viết…" className="mt-2 w-full resize-y rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 py-3 text-sm leading-6 text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]" />
            </div>
            <div>
              <span className="block text-sm font-black text-[var(--foreground)]">Ảnh / video / tệp đính kèm (tối đa 5)</span>
              <input ref={fileRef} type="file" multiple accept="image/*,video/*,.pdf,.zip,.rar,.docx" className="hidden" onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} />
              <button type="button" onClick={() => fileRef.current?.click()} className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--background)] px-4 py-6 text-sm font-bold text-[var(--foreground)] transition hover:border-[var(--primary)]">
                <Paperclip size={17} className="text-[var(--primary)]" /> Thêm ảnh, video hoặc tệp
              </button>
              {files.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {files.map((f, i) => (
                    <li key={`${f.name}-${i}`} className="flex items-center gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2.5">
                      <FileUp size={17} className="shrink-0 text-[var(--primary)]" />
                      <span className="min-w-0 flex-1 truncate text-sm font-bold text-[var(--foreground)]">{f.name}</span>
                      <button type="button" aria-label={`Xóa tệp ${f.name}`} onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))} className="grid size-7 shrink-0 place-items-center rounded-lg text-[var(--muted)] hover:bg-red-50 hover:text-red-600">
                        <Trash2 size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="flex items-center justify-between gap-3 pt-1">
              <button type="button" onClick={onClose} className="neo-button-secondary h-12">Hủy</button>
              <button type="button" onClick={submit} className="neo-button h-12 px-6">Đăng bài</button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
