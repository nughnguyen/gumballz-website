"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Check, ChevronLeft, ChevronRight, Eye, ExternalLink, LoaderCircle, MessageCircle, ShieldCheck, ShoppingBag, Star, Store, Truck, Wallet, X } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";
import { useToast } from "../../components/Toast";

type Product = { id: string; title: string; slug: string; category: "tool" | "key" | "coiz" | "game_account"; account_sale_mode?: "single" | "mystery"; account_screenshots?: string[]; gallery_urls?: string[]; description: string; cover_image_url: string | null; demo_url: string | null; price_vnd: number; discount_percent: number; key_duration_days: number | null; stock_count: number | null; tags: string[]; highlights: string[]; is_featured: boolean; view_count: number; download_count: number; sales_count: number };
const money = (n: number) => n === 0 ? "Miễn phí" : `${new Intl.NumberFormat("vi-VN").format(n)} ₫`;
const currency = (n: number) => `${new Intl.NumberFormat("vi-VN").format(n)} ₫`;
const categoryLabel: Record<Product["category"], string> = { tool: "Tool", key: "Key", coiz: "Coiz", game_account: "Tài khoản game" };

export default function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const router = useRouter(); const searchParams = useSearchParams();
  const { toast } = useToast();
  const [product, setProduct] = useState<Product | null>(null); const [loading, setLoading] = useState(true);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [showPaymentOptions, setShowPaymentOptions] = useState(false); const [walletBalance, setWalletBalance] = useState<number | null>(null); const [busy, setBusy] = useState(false); const [notice, setNotice] = useState(""); const [voucherCode, setVoucherCode] = useState("");
  const [tab, setTab] = useState<"desc" | "warranty">("desc");
  const [related, setRelated] = useState<Product[]>([]);
  const [reviewStars, setReviewStars] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const checkoutHandled = useRef(false);

  useEffect(() => { let active = true; void params.then(({ slug }) => fetch(`/api/products/${encodeURIComponent(slug)}`, { cache: "no-store" }).then(r => r.json()).then(result => { if (active && result.success) setProduct(result.data); }).catch(() => {}).finally(() => { if (active) setLoading(false); })); return () => { active = false; }; }, [params]);
  useEffect(() => { setActiveImageIndex(0); }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    let active = true;
    void fetch("/api/products", { cache: "no-store" }).then(r => r.json()).then(d => {
      if (active && d.success) {
        setRelated(((d.data || []) as Product[]).filter(p => p.category === product.category && p.id !== product.id).slice(0, 4));
      }
    }).catch(() => {});
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return;
      try {
        const res = await fetch("/api/wallet", { headers: { Authorization: `Bearer ${data.session.access_token}` }, cache: "no-store" });
        const w = await res.json();
        if (active && res.ok && w.success) setWalletBalance(Number(w.balance) || 0);
      } catch { /* ẩn số dư khi không tải được */ }
    })();
    return () => { active = false; };
  }, [product]);

  const checkout = useCallback(async (p: Product, paymentMethod: "wallet" | "banking") => {
    setNotice(""); setBusy(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) { router.push(`/login?next=${encodeURIComponent(`/store/${p.slug}?checkout=1`)}`); return; }
      const accessToken = sessionData.session.access_token;
      const response = await fetch("/api/products/checkout", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` }, body: JSON.stringify({ productId: p.id, paymentMethod, voucherCode }) });
      const order = await response.json();
      if (!response.ok || !order.success) { setNotice(order.error || "Không thể tạo đơn hàng."); return; }
      setShowPaymentOptions(false);
      if (order.paidWithWallet || order.free) {
        if (order.category === "key") {
          const check = await fetch(`/api/check-transaction?id=${encodeURIComponent(order.id)}`, { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
          const issued = await check.json();
          if (issued.success && issued.key) { router.push(`/keys/claim?key=${encodeURIComponent(issued.key)}`); return; }
        }
        router.push("/account"); return;
      }
      const expiry = Math.floor(Date.now() / 1000) + 600;
      router.push(`/payment?amount=${order.amount}&content=${encodeURIComponent(order.content)}&method=Banking&expiry=${expiry}&txId=${order.id}`);
    } catch { setNotice("Máy chủ chưa phản hồi. Vui lòng thử lại."); } finally { setBusy(false); }
  }, [router, voucherCode]);

  const openPaymentOptions = useCallback(async (p: Product) => {
    setNotice("");
    if (p.category === "coiz") { router.push("/store/coiz"); return; }
    if (p.price_vnd === 0) { await checkout(p, "banking"); return; }
    setBusy(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) { router.push(`/login?next=${encodeURIComponent(`/store/${p.slug}?checkout=1`)}`); return; }
      setShowPaymentOptions(true);
      const response = await fetch("/api/wallet", { headers: { Authorization: `Bearer ${sessionData.session.access_token}` }, cache: "no-store" });
      const wallet = await response.json();
      if (!response.ok || !wallet.success) { setNotice(wallet.error || "Không tải được số dư ví."); return; }
      setWalletBalance(Number(wallet.balance) || 0);
    } catch { setNotice("Không tải được số dư ví."); } finally { setBusy(false); }
  }, [checkout, router]);

  useEffect(() => {
    if (!loading && product && searchParams.get("checkout") === "1" && !checkoutHandled.current) { checkoutHandled.current = true; void openPaymentOptions(product); }
  }, [loading, openPaymentOptions, product, searchParams]);

  if (loading) return <main className="min-h-screen bg-[var(--background)] px-5 pt-6"><div className="mx-auto max-w-6xl animate-pulse rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--surface)] p-8"><div className="h-72 rounded-xl bg-[var(--background)]" /><div className="mt-6 h-8 w-2/3 rounded bg-[var(--background)]" /></div></main>;
  if (!product) return <main className="min-h-screen bg-[var(--background)] px-5 pt-6"><div className="mx-auto max-w-5xl rounded-2xl bg-[var(--surface)] p-8 text-center"><h1 className="text-3xl font-black text-[var(--primary)]">Không tìm thấy sản phẩm</h1><Link href="/store" className="mt-5 inline-flex items-center gap-2 font-bold text-[var(--primary)] underline"><ArrowLeft size={17} /> Về cửa hàng</Link></div></main>;

  const inStock = product.stock_count === null || product.stock_count > 0;
  const productImages = [product.cover_image_url, ...(product.gallery_urls || [])].filter((url): url is string => Boolean(url));
  const activeImage = productImages[activeImageIndex];
  const price = Math.round(product.price_vnd * (100 - (product.discount_percent || 0)) / 100);

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-[var(--muted)]">
        <Link href="/" className="font-medium hover:text-[var(--primary)]">Trang chủ</Link>
        <span aria-hidden="true">/</span>
        <Link href="/store" className="font-medium hover:text-[var(--primary)]">Cửa hàng</Link>
        <span aria-hidden="true">/</span>
        <span className="truncate font-bold text-[var(--foreground)]">{product.title}</span>
      </nav>

      <div className="mt-4">
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-[var(--background)] px-3 py-1 text-xs font-black uppercase text-[var(--primary)] ring-1 ring-[var(--border-strong)]">{categoryLabel[product.category]}</span>
          {product.is_featured && <span className="rounded-full bg-red-500 px-3 py-1 text-xs font-black uppercase text-white">HOT</span>}
          {product.discount_percent > 0 && <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-black text-red-700">-{product.discount_percent}%</span>}
        </div>
        <h1 className="mt-3 text-2xl font-black leading-tight text-[var(--foreground)] sm:text-3xl">{product.title}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[var(--muted)]">
          <span className="inline-flex items-center gap-1"><Eye size={15} /> {(product.view_count || 0).toLocaleString("vi-VN")} lượt xem</span>
          <span className="inline-flex items-center gap-1"><ShoppingBag size={15} /> {(product.sales_count || 0).toLocaleString("vi-VN")} đã bán</span>
          <span className="inline-flex items-center gap-1"><Truck size={15} /> Bàn giao ngay sau khi thanh toán</span>
        </p>
      </div>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-5">
          <section aria-label="Ảnh sản phẩm" className="chocode-card overflow-hidden">
            <div className="group relative flex aspect-[16/10] items-center justify-center overflow-hidden bg-[var(--background)]">
              {activeImage ? <img key={activeImage} src={activeImage} alt={`${product.title} — ảnh ${activeImageIndex + 1}`} className="size-full object-contain transition-opacity duration-300" /> : <div className="grid size-full place-items-center text-7xl font-black text-[var(--primary)]">GZ</div>}
              {productImages.length > 1 && (
                <>
                  <button type="button" onClick={() => setActiveImageIndex(index => (index - 1 + productImages.length) % productImages.length)} aria-label="Xem ảnh trước" className="absolute left-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-[var(--border-strong)] bg-white/90 text-[var(--primary)] shadow-lg transition hover:scale-105"><ChevronLeft size={22} /></button>
                  <button type="button" onClick={() => setActiveImageIndex(index => (index + 1) % productImages.length)} aria-label="Xem ảnh tiếp theo" className="absolute right-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-[var(--border-strong)] bg-white/90 text-[var(--primary)] shadow-lg transition hover:scale-105"><ChevronRight size={22} /></button>
                  <span className="absolute bottom-3 right-3 rounded-full bg-black/85 px-3 py-1 text-xs font-bold text-white">{activeImageIndex + 1} / {productImages.length}</span>
                </>
              )}
            </div>
            {productImages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto border-t border-[var(--border-strong)] p-3" role="tablist" aria-label="Ảnh sản phẩm">
                {productImages.map((url, index) => (
                  <button key={`${url}-${index}`} type="button" role="tab" aria-selected={activeImageIndex === index} aria-label={`Xem ảnh ${index + 1}`} onClick={() => setActiveImageIndex(index)} className={`size-[4.5rem] shrink-0 overflow-hidden rounded-xl border-2 bg-[var(--surface)] transition sm:size-20 ${activeImageIndex === index ? "border-[var(--primary)]" : "border-transparent opacity-70 hover:opacity-100"}`}>
                    <img src={url} alt="" loading="lazy" className="size-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </section>

          <section aria-label="Người bán" className="chocode-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-[var(--primary)] text-xl font-black text-white">G</span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-base font-black text-[var(--foreground)]">
                GumballZ Hub
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary-light)] px-2 py-0.5 text-[11px] font-black text-[var(--primary)]"><ShieldCheck size={12} /> Gian hàng chính thức</span>
              </p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {(product.view_count || 0).toLocaleString("vi-VN")} lượt xem · {(product.sales_count || 0).toLocaleString("vi-VN")} đã bán
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link href="/store" className="neo-button-secondary h-10 !px-4 !text-xs"><Store size={15} /> Xem gian hàng</Link>
              <Link href="/contact" className="neo-button h-10 !px-4 !text-xs"><MessageCircle size={15} /> Nhắn người bán</Link>
            </div>
          </section>

          <section aria-label="Mô tả và bảo hành" className="chocode-card p-5 sm:p-6">
            <div className="flex gap-2 border-b border-[var(--border-strong)]" role="tablist" aria-label="Thông tin sản phẩm">
              {([
                { key: "desc", label: "Mô tả chi tiết" },
                { key: "warranty", label: "Chính sách bảo hành" },
              ] as const).map((t) => (
                <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)} className={`-mb-px border-b-2 px-3 pb-3 pt-1 text-sm font-black transition ${tab === t.key ? "border-[var(--primary)] text-[var(--primary)]" : "border-transparent text-[var(--muted)] hover:text-[var(--foreground)]"}`}>
                  {t.label}
                </button>
              ))}
            </div>
            {tab === "desc" ? (
              <div className="pt-4">
                <p className="whitespace-pre-line text-sm leading-7 text-[var(--foreground)]/90">{product.description}</p>
                {product.highlights?.length > 0 && (
                  <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                    {product.highlights.map((item, index) => (
                      <li key={index} className="flex gap-2 text-sm leading-6"><Check size={17} className="mt-0.5 shrink-0 text-[var(--primary)]" />{item}</li>
                    ))}
                  </ul>
                )}
                {(product.tags || []).length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-2">
                    {product.tags.map(tag => <span key={tag} className="rounded-full border border-[var(--border-strong)] bg-[var(--background)] px-3 py-1 text-xs font-semibold">{tag}</span>)}
                  </div>
                )}
                {product.category === "game_account" && (
                  <p className="mt-4 rounded-xl bg-[var(--background)] p-3.5 text-sm font-bold">
                    {product.account_sale_mode === "mystery" ? "Túi mù: hệ thống giao ngẫu nhiên một tài khoản sau khi xác nhận thanh toán." : "Acc lẻ: thông tin đăng nhập sẽ hiện trong tài khoản sau thanh toán."}
                  </p>
                )}
              </div>
            ) : (
              <p className="pt-4 text-sm leading-7 text-[var(--muted)]">
                Người bán chưa công bố chính sách bảo hành cho sản phẩm này. Nếu sản phẩm lỗi hoặc không đúng mô tả, liên hệ hỗ trợ kèm mã đơn để được kiểm tra.
              </p>
            )}
          </section>

          <section aria-label="Đánh giá" className="chocode-card p-5 sm:p-6">
            <h2 className="text-lg font-black text-[var(--foreground)]">Đánh giá</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">Chưa có đánh giá nào cho sản phẩm này.</p>
            <div className="mt-5 border-t border-[var(--border-strong)] pt-5">
              <p className="text-sm font-black text-[var(--foreground)]">Viết đánh giá của bạn</p>
              <div className="mt-2 flex gap-1" role="radiogroup" aria-label="Chọn số sao">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button key={s} type="button" role="radio" aria-checked={reviewStars === s} aria-label={`${s} sao`} onClick={() => setReviewStars(s)} className="p-0.5">
                    <Star size={22} className={s <= reviewStars ? "fill-amber-400 text-amber-400" : "text-[var(--muted)]"} />
                  </button>
                ))}
              </div>
              <textarea value={reviewText} onChange={(e) => setReviewText(e.target.value)} rows={3} placeholder="Chia sẻ trải nghiệm của bạn về sản phẩm…" aria-label="Nội dung đánh giá" className="mt-3 w-full resize-y rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 py-3 text-sm leading-6 text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]" />
              <button type="button" disabled={!reviewText.trim()} onClick={() => { setReviewText(""); toast("Tính năng đánh giá sắp mở", { kind: "info", message: "Đánh giá sẽ khả dụng sau khi tính năng hoàn thiện." }); }} className="neo-button mt-3 h-11 disabled:opacity-40">
                Gửi đánh giá
              </button>
            </div>
          </section>
        </div>

        <aside aria-label="Mua sản phẩm" className="chocode-card sticky top-24 p-5 sm:p-6 lg:top-24">
          <div className="flex flex-wrap items-center gap-2">
            {product.discount_percent > 0 && <del className="text-sm font-bold text-red-600">{money(product.price_vnd)}</del>}
            <strong className="text-4xl font-black tabular-nums text-[var(--primary)]">{money(price)}</strong>
            {product.discount_percent > 0 && <span className="rounded bg-red-100 px-2 py-1 text-xs font-black text-red-700">-{product.discount_percent}%</span>}
          </div>
          {product.category === "key" && product.key_duration_days && <p className="mt-2 text-xs font-bold text-[var(--muted)]">Thời hạn: {product.key_duration_days} ngày</p>}
          <p className="mt-3">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black ${inStock ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-800"}`}>
              <span className={`size-2 rounded-full ${inStock ? "bg-emerald-500" : "bg-rose-500"}`} /> {inStock ? "Còn hàng" : "Hết hàng"}
            </span>
          </p>
          <p className="mt-4 flex items-center gap-2 rounded-xl bg-[var(--background)] p-3.5 text-sm font-bold text-[var(--foreground)]">
            <Wallet size={17} className="shrink-0 text-[var(--primary)]" />
            Số dư ví của bạn: {walletBalance === null ? "Đăng nhập để xem" : currency(walletBalance)}
          </p>
          {notice && <p role="status" className="mt-3 rounded-xl bg-[var(--background)] p-3 text-sm font-semibold text-[var(--primary)]">{notice}</p>}
          <button type="button" onClick={() => void openPaymentOptions(product)} disabled={!inStock || busy} className="neo-button mt-4 h-12 w-full justify-center text-base disabled:opacity-50">
            {busy ? <><LoaderCircle className="animate-spin" size={18} /> Đang chuẩn bị…</> : product.price_vnd === 0 ? "Nhận sản phẩm" : "Thanh toán bằng số dư ví"}
          </button>
          <button type="button" onClick={() => void openPaymentOptions(product)} disabled={!inStock || busy} className="neo-button-secondary mt-2.5 h-12 w-full justify-center disabled:opacity-50">
            Mua ngay <ArrowUpRight size={17} />
          </button>
          {product.demo_url && <a href={product.demo_url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--primary)] hover:underline"><ExternalLink size={15} /> Xem demo</a>}
          <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-[var(--muted)]">
            <Truck size={15} className="mt-0.5 shrink-0" /> Giao hàng ngay sau khi hệ thống xác nhận thanh toán. Key và tài khoản hiện trong mục Tài khoản của bạn.
          </p>
        </aside>
      </div>

      {related.length > 0 && (
        <section aria-label="Sản phẩm gợi ý cùng loại" className="mt-8">
          <h2 className="text-lg font-black text-[var(--foreground)]">Sản phẩm gợi ý cùng loại</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <Link key={p.id} href={`/store/${p.slug}`} className="chocode-card group overflow-hidden">
                <div className="relative aspect-[16/9] bg-[var(--background)]">
                  {p.cover_image_url ? <img src={p.cover_image_url} alt="" loading="lazy" className="size-full object-cover" /> : <div className="grid size-full place-items-center text-2xl font-black text-[var(--primary)]">GZ</div>}
                </div>
                <div className="p-4">
                  <h3 className="line-clamp-2 min-h-10 text-sm font-black leading-5 text-[var(--foreground)] group-hover:text-[var(--primary)]">{p.title}</h3>
                  <p className="mt-2 text-base font-black text-[var(--primary)]">{money(Math.round(p.price_vnd * (100 - (p.discount_percent || 0)) / 100))}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {showPaymentOptions && (
        <div className="fixed inset-0 z-[100] grid place-items-center bg-black/55 p-4" role="dialog" aria-modal="true" aria-labelledby="product-payment-title">
          <section className="w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-[var(--elevation-popover)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-widest text-[var(--primary)]">Thanh toán</p>
                <h2 id="product-payment-title" className="mt-1 text-2xl font-black text-[var(--primary)]">Chọn cách thanh toán</h2>
              </div>
              <button type="button" onClick={() => setShowPaymentOptions(false)} aria-label="Đóng" className="rounded-lg p-2 text-[var(--muted)] hover:bg-[var(--background)]"><X size={19} /></button>
            </div>
            <p className="mt-4 font-bold">{product.title} · {money(price)}</p>
            <label className="mt-3 block text-sm font-bold">Voucher code<input value={voucherCode} onChange={e => setVoucherCode(e.target.value.toUpperCase())} maxLength={32} className="neo-field mt-1 w-full" placeholder="Enter a code" /></label>
            <p className="mt-3 rounded-xl bg-[var(--background)] p-3 text-sm font-bold text-[var(--primary)]">Số dư ví hiện tại: {walletBalance === null ? "—" : currency(walletBalance)}</p>
            {walletBalance !== null && walletBalance < price && <p className="mt-2 text-sm font-semibold text-rose-700">Ví còn thiếu {money(price - walletBalance)}.</p>}
            {notice && <p role="status" className="mt-3 rounded-xl bg-[var(--background)] p-3 text-sm font-semibold text-[var(--primary)]">{notice}</p>}
            <button type="button" onClick={() => void checkout(product, "wallet")} disabled={busy} className="neo-button mt-5 w-full disabled:cursor-not-allowed disabled:opacity-50">{busy ? <><LoaderCircle size={17} className="animate-spin" /> Đang xử lý…</> : "Thanh toán bằng ví"}</button>
            <button type="button" onClick={() => void checkout(product, "banking")} disabled={busy} className="neo-button-secondary mt-3 w-full">Chuyển khoản ngân hàng</button>
            <button type="button" onClick={() => setShowPaymentOptions(false)} disabled={busy} className="mt-4 w-full text-sm font-bold text-[var(--muted)] underline">Để sau</button>
          </section>
        </div>
      )}
    </main>
  );
}
