"use client";

import { useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  ArrowRight,
  Bold,
  CheckCircle2,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  Redo,
  Underline,
  Undo,
  X,
} from "lucide-react";
import { useToast } from "./Toast";

const CATEGORIES = ["Tool / Script", "Key bản quyền", "Coiz", "Tài khoản game", "Minecraft", "Roblox", "Khác"];

const DELIVERY_METHODS = [
  { key: "file", label: "Tải file", desc: "Người mua tải file sau khi thanh toán" },
  { key: "key", label: "Gửi key", desc: "Hệ thống cấp key cho người mua" },
  { key: "account", label: "Tài khoản", desc: "Bàn giao thông tin tài khoản" },
  { key: "manual", label: "Bàn giao thủ công", desc: "Bạn tự liên hệ và bàn giao cho người mua" },
] as const;

type DeliveryMethod = (typeof DELIVERY_METHODS)[number]["key"];

function exec(cmd: string) {
  document.execCommand(cmd, false);
}

export default function AddProductDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [summary, setSummary] = useState("");
  const [descHtml, setDescHtml] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [badge, setBadge] = useState("HOT");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [delivery, setDelivery] = useState<DeliveryMethod>("file");
  const [deliveryNote, setDeliveryNote] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const descRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const descText = (descRef.current?.innerText ?? "").trim();

  function nextFromStep1() {
    if (!name.trim()) { toast("Thiếu tên sản phẩm", { kind: "error", message: "Vui lòng nhập tên sản phẩm." }); return; }
    if (!summary.trim()) { toast("Thiếu tóm tắt", { kind: "error", message: "Vui lòng nhập tóm tắt ngắn về sản phẩm." }); return; }
    setStep(2);
  }

  function submit() {
    const draft = { name, summary, descHtml, category, badge, price, stock, coverUrl, coverFile: coverFile?.name ?? "", delivery, deliveryNote, createdAt: new Date().toISOString() };
    try {
      const saved = JSON.parse(localStorage.getItem("gz-product-drafts") ?? "[]") as unknown[];
      saved.push(draft);
      localStorage.setItem("gz-product-drafts", JSON.stringify(saved));
    } catch { /* bỏ qua */ }
    setSubmitted(true);
  }

  const toolbarBtn = "grid size-8 place-items-center rounded-lg text-[var(--muted)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]";

  return (
    <div className="fixed inset-0 z-[100] flex overflow-y-auto bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Đăng bán sản phẩm mới">
      <section className="neo-card m-auto w-full max-w-[820px] bg-[var(--surface)] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-[var(--foreground)]">Đăng bán sản phẩm mới</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">Điền thông tin sản phẩm, chọn cách bàn giao rồi xác nhận để gửi yêu cầu đăng bán.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="grid size-9 shrink-0 place-items-center rounded-xl border border-[var(--border-strong)] text-[var(--muted)] hover:bg-[var(--button-hover)] hover:text-[var(--foreground)]">
            <X size={18} />
          </button>
        </div>

        {submitted ? (
          <div className="flex flex-col items-center p-8 text-center sm:p-12">
            <span className="grid size-16 place-items-center rounded-2xl bg-emerald-100 text-emerald-600">
              <CheckCircle2 size={32} />
            </span>
            <h3 className="mt-5 text-xl font-black text-[var(--foreground)]">Đã lưu yêu cầu đăng bán</h3>
            <p className="mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
              Thông tin sản phẩm “{name}” đã được lưu trên thiết bị này. Đội ngũ GumballZ sẽ xem xét sau khi tính năng đăng bán hoàn thiện.
            </p>
            <button type="button" onClick={onClose} className="neo-button mt-6 h-11">Đóng lại</button>
          </div>
        ) : (
          <>
            <ol className="mt-5 flex items-center">
              {(["Thông tin", "Bàn giao", "Xác nhận"] as const).map((label, i) => {
                const n = i + 1;
                const done = n < step;
                const current = n === step;
                return (
                  <li key={label} className={`flex items-center ${i < 2 ? "flex-1" : ""}`}>
                    <div className="flex flex-col items-center gap-1.5">
                      <span className={`grid size-9 place-items-center rounded-full border-2 text-xs font-black ${done ? "border-[var(--primary)] bg-[var(--primary)] text-white" : current ? "border-[var(--primary)] bg-[var(--surface)] text-[var(--primary)]" : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--muted)]"}`}>
                        {done ? "✓" : n}
                      </span>
                      <span className={`whitespace-nowrap text-xs font-bold ${current ? "text-[var(--primary)]" : "text-[var(--muted)]"}`}>{label}</span>
                    </div>
                    {i < 2 && <div className={`mx-3 mb-5 h-0.5 flex-1 rounded ${n < step ? "bg-[var(--primary)]" : "bg-[var(--border-strong)]"}`} />}
                  </li>
                );
              })}
            </ol>

            {step === 1 && (
              <div className="mt-6 space-y-5">
                <div>
                  <label htmlFor="add-name" className="block text-sm font-black text-[var(--foreground)]">Tên sản phẩm <span className="text-red-600">*</span></label>
                  <input id="add-name" value={name} onChange={(e) => setName(e.target.value)} type="text" placeholder="Ví dụ: Tool auto farm XYZ" className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]" />
                </div>
                <div>
                  <label htmlFor="add-summary" className="block text-sm font-black text-[var(--foreground)]">Tóm tắt ngắn <span className="text-red-600">*</span></label>
                  <input id="add-summary" value={summary} onChange={(e) => setSummary(e.target.value)} type="text" placeholder="Mô tả sản phẩm trong một câu ngắn" className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]" />
                </div>
                <div>
                  <span className="block text-sm font-black text-[var(--foreground)]">Mô tả chi tiết</span>
                  <div className="mt-2 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--background)] focus-within:border-[var(--primary)]">
                    <div className="flex flex-wrap items-center gap-0.5 border-b border-[var(--border-strong)] bg-[var(--surface)] p-1.5" role="toolbar" aria-label="Định dạng mô tả">
                      <button type="button" aria-label="In đậm" onMouseDown={(e) => { e.preventDefault(); exec("bold"); }} className={toolbarBtn}><Bold size={16} /></button>
                      <button type="button" aria-label="In nghiêng" onMouseDown={(e) => { e.preventDefault(); exec("italic"); }} className={toolbarBtn}><Italic size={16} /></button>
                      <button type="button" aria-label="Gạch chân" onMouseDown={(e) => { e.preventDefault(); exec("underline"); }} className={toolbarBtn}><Underline size={16} /></button>
                      <span className="mx-1 h-5 w-px bg-[var(--border-strong)]" />
                      <button type="button" aria-label="Gạch đầu dòng" onMouseDown={(e) => { e.preventDefault(); exec("insertUnorderedList"); }} className={toolbarBtn}><List size={16} /></button>
                      <button type="button" aria-label="Đánh số" onMouseDown={(e) => { e.preventDefault(); exec("insertOrderedList"); }} className={toolbarBtn}><ListOrdered size={16} /></button>
                      <span className="mx-1 h-5 w-px bg-[var(--border-strong)]" />
                      <button type="button" aria-label="Căn trái" onMouseDown={(e) => { e.preventDefault(); exec("justifyLeft"); }} className={toolbarBtn}><AlignLeft size={16} /></button>
                      <button type="button" aria-label="Căn giữa" onMouseDown={(e) => { e.preventDefault(); exec("justifyCenter"); }} className={toolbarBtn}><AlignCenter size={16} /></button>
                      <button type="button" aria-label="Căn phải" onMouseDown={(e) => { e.preventDefault(); exec("justifyRight"); }} className={toolbarBtn}><AlignRight size={16} /></button>
                      <span className="mx-1 h-5 w-px bg-[var(--border-strong)]" />
                      <button type="button" aria-label="Hoàn tác" onMouseDown={(e) => { e.preventDefault(); exec("undo"); }} className={toolbarBtn}><Undo size={16} /></button>
                      <button type="button" aria-label="Làm lại" onMouseDown={(e) => { e.preventDefault(); exec("redo"); }} className={toolbarBtn}><Redo size={16} /></button>
                    </div>
                    <div
                      ref={descRef}
                      contentEditable
                      suppressContentEditableWarning
                      role="textbox"
                      aria-multiline="true"
                      aria-label="Mô tả chi tiết (hỗ trợ Markdown)"
                      data-placeholder="Mô tả chi tiết sản phẩm… Hỗ trợ Markdown."
                      onInput={(e) => setDescHtml((e.target as HTMLDivElement).innerHTML)}
                      className="min-h-32 w-full px-4 py-3 text-sm leading-6 text-[var(--foreground)] outline-none empty:before:content-[attr(data-placeholder)] empty:before:text-[var(--muted)]"
                    />
                  </div>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="add-category" className="block text-sm font-black text-[var(--foreground)]">Danh mục</label>
                    <select id="add-category" value={category} onChange={(e) => setCategory(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-3 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)]">
                      {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="add-badge" className="block text-sm font-black text-[var(--foreground)]">Nhãn badge</label>
                    <input id="add-badge" value={badge} onChange={(e) => setBadge(e.target.value)} type="text" placeholder="HOT" className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]" />
                  </div>
                  <div>
                    <label htmlFor="add-price" className="block text-sm font-black text-[var(--foreground)]">Giá bán (VND)</label>
                    <input id="add-price" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ""))} type="text" inputMode="numeric" placeholder="Ví dụ: 99000 (để trống = miễn phí)" className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]" />
                  </div>
                  <div>
                    <label htmlFor="add-stock" className="block text-sm font-black text-[var(--foreground)]">Tồn kho</label>
                    <input id="add-stock" value={stock} onChange={(e) => setStock(e.target.value.replace(/[^\d]/g, ""))} type="text" inputMode="numeric" placeholder="Để trống = không giới hạn" className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]" />
                  </div>
                </div>
                <div>
                  <span className="block text-sm font-black text-[var(--foreground)]">Ảnh bìa</span>
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setCoverFile(f); e.target.value = ""; }} />
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <button type="button" onClick={() => fileRef.current?.click()} className="neo-button-secondary h-12 shrink-0">
                      <ImagePlus size={17} /> {coverFile ? coverFile.name : "Tải ảnh lên"}
                    </button>
                    <input value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} type="url" placeholder="Hoặc dán URL ảnh bìa…" className="h-12 min-w-0 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]" />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 pt-1">
                  <button type="button" onClick={onClose} className="neo-button-secondary h-12">Hủy</button>
                  <button type="button" onClick={nextFromStep1} className="neo-button h-12 px-6">Tiếp tục <ArrowRight size={17} /></button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="mt-6 space-y-5">
                <div>
                  <span className="block text-sm font-black text-[var(--foreground)]">Cách bàn giao cho người mua</span>
                  <div className="mt-2 grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Cách bàn giao">
                    {DELIVERY_METHODS.map((m) => (
                      <button key={m.key} type="button" role="radio" aria-checked={delivery === m.key} onClick={() => setDelivery(m.key)} className={`rounded-2xl border-2 p-4 text-left transition ${delivery === m.key ? "border-[var(--primary)] bg-[var(--primary-light)]" : "border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--primary)]"}`}>
                        <span className="block text-sm font-black text-[var(--foreground)]">{m.label}</span>
                        <span className="mt-0.5 block text-xs leading-5 text-[var(--muted)]">{m.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label htmlFor="add-delivery-note" className="block text-sm font-black text-[var(--foreground)]">Ghi chú bàn giao</label>
                  <textarea id="add-delivery-note" value={deliveryNote} onChange={(e) => setDeliveryNote(e.target.value)} rows={4} placeholder="Hướng dẫn người mua nhận hàng, thời gian bàn giao, lưu ý…" className="mt-2 w-full resize-y rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 py-3 text-sm leading-6 text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]" />
                </div>
                <div className="flex items-center justify-between gap-3 pt-1">
                  <button type="button" onClick={() => setStep(1)} className="neo-button-secondary h-12"><ArrowLeft size={17} /> Quay lại</button>
                  <button type="button" onClick={() => setStep(3)} className="neo-button h-12 px-6">Tiếp tục <ArrowRight size={17} /></button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="mt-6">
                <h3 className="text-base font-black text-[var(--foreground)]">Xác nhận thông tin đăng bán</h3>
                <dl className="mt-4 divide-y divide-[var(--border-strong)]">
                  {[
                    { label: "Tên sản phẩm", value: name },
                    { label: "Tóm tắt ngắn", value: summary },
                    { label: "Mô tả chi tiết", value: descText || "—" },
                    { label: "Danh mục", value: category },
                    { label: "Nhãn badge", value: badge || "—" },
                    { label: "Giá bán", value: price ? `${Number(price).toLocaleString("vi-VN")}₫` : "Miễn phí" },
                    { label: "Tồn kho", value: stock ? `${Number(stock)}` : "Không giới hạn" },
                    { label: "Ảnh bìa", value: coverFile ? coverFile.name : coverUrl || "Chưa có" },
                    { label: "Cách bàn giao", value: DELIVERY_METHODS.find((m) => m.key === delivery)?.label ?? delivery },
                    { label: "Ghi chú bàn giao", value: deliveryNote || "—" },
                  ].map((row) => (
                    <div key={row.label} className="grid gap-1 py-3 first:pt-0 sm:grid-cols-[180px_1fr] sm:gap-4">
                      <dt className="text-sm text-[var(--muted)]">{row.label}</dt>
                      <dd className="break-words text-sm font-bold text-[var(--foreground)]">{row.value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-6 flex items-center justify-between gap-3">
                  <button type="button" onClick={() => setStep(2)} className="neo-button-secondary h-12"><ArrowLeft size={17} /> Quay lại</button>
                  <button type="button" onClick={submit} className="neo-button h-12 px-6">Đăng bán sản phẩm</button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
