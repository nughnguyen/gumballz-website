"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, Box, ChevronLeft, ChevronRight, KeyRound, LayoutGrid, List, ShoppingBag } from "lucide-react";

// Data flow unchanged: same fetch, same Product shape, same is_featured filter.
// Only the presentation changed: Chocode-style 4-col grid + filter bar instead of carousel.
type Product = { id:string; title:string; slug:string; category:"tool"|"key"|"coiz"; description:string; cover_image_url:string|null; price_vnd:number; discount_percent:number; tags:string[]; stock_count:number|null; is_featured:boolean; sales_count:number; created_at:string };
const money = (n:number) => n === 0 ? "Miễn phí" : `${new Intl.NumberFormat("vi-VN").format(n)} ₫`;
const finalPrice = (p: Product) => p.discount_percent > 0 ? Math.round(p.price_vnd * (100 - p.discount_percent) / 100) : p.price_vnd;

const categoryLabels: Record<string, string> = { all: "Tất cả danh mục", tool: "Công cụ số", key: "Key bản quyền", coiz: "Coiz" };

export default function FeaturedProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("featured");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);

  useEffect(() => { let mounted = true; fetch("/api/products", { cache: "no-store" }).then(r => r.json()).then(d => { if (mounted && d.success) setProducts((d.data as Product[]).filter(p => p.is_featured)); }).catch(() => {}).finally(() => { if (mounted) setLoaded(true); }); return () => { mounted = false; }; }, []);

  const visible = useMemo(() => {
    const list = category === "all" ? products : products.filter(p => p.category === category);
    const sorted = [...list];
    if (sort === "price-asc") sorted.sort((a, b) => finalPrice(a) - finalPrice(b));
    if (sort === "price-desc") sorted.sort((a, b) => finalPrice(b) - finalPrice(a));
    if (sort === "best-selling") sorted.sort((a, b) => (b.sales_count || 0) - (a.sales_count || 0));
    if (sort === "newest") sorted.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
    return sorted;
  }, [products, category, sort]);

  // Lưới kiểu Chocode: 1 cột mobile, 2 cột sm, 3 cột lg, 4 cột 2xl.
  const PAGE_SIZE = 8;
  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageItems = visible.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const rangeStart = visible.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(safePage * PAGE_SIZE, visible.length);

  const header = (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-baseline gap-2.5">
        <h2 className="text-lg font-semibold text-[var(--foreground)]">Sản phẩm mới</h2>
        <span className="text-sm tabular-nums text-[var(--muted)]">({loaded ? `${visible.length} sản phẩm` : "…"})</span>
      </div>
      <Link href="/store" className="group inline-flex h-8 shrink-0 items-center gap-1 text-sm font-medium text-[var(--primary)]"><span className="group-hover:underline">Xem tất cả</span><ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" /></Link>
    </div>
  );

  if (!loaded) return <div>{header}<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="animate-pulse rounded-2xl bg-[var(--surface)] p-4 shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)]"><div className="aspect-[16/10] rounded-xl bg-[var(--skeleton)]" /><div className="mt-3 h-5 w-2/3 rounded bg-[var(--skeleton)]" /><div className="mt-2 h-4 w-full rounded bg-[var(--skeleton)]" /></div>)}</div></div>;

  if (products.length === 0) return <div>{header}<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[
    { title: "Tool số", cat: "tool", desc: "Công cụ số gọn gàng, mô tả rõ ràng và có hướng dẫn sử dụng.", icon: Box },
    { title: "Key bản quyền", cat: "key", desc: "Chọn thời hạn phù hợp, kiểm tra trạng thái ngay tại GumballZ.", icon: KeyRound },
    { title: "Coiz", cat: "coiz", desc: "Nạp Coiz và theo dõi giao dịch qua trang thanh toán quen thuộc.", icon: ArrowUpRight },
  ].map(x => <Link key={x.cat} href={x.cat === "coiz" ? "/store/coiz" : `/store?category=${x.cat}`} className="chocode-card group flex min-h-52 flex-col p-6"><span className="grid size-12 place-items-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]"><x.icon size={21} /></span><h3 className="mt-5 text-xl font-bold text-[var(--foreground)]">{x.title}</h3><p className="mt-2 text-sm leading-6 text-[var(--muted)]">{x.desc}</p><span className="mt-auto pt-5 text-sm font-bold text-[var(--primary)]">Khám phá <ArrowUpRight size={15} className="inline" /></span></Link>)}</div></div>;

  return (
    <div>
      {header}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="w-full sm:w-52">
          <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} aria-label="Danh mục" className="chocode-field !h-11 !w-full !py-0 !text-base md:!h-10 md:!text-sm">
            {Object.entries(categoryLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div className="flex flex-1 items-center justify-end gap-2">
          <div className="w-36 sm:w-44">
            <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} aria-label="Sắp xếp" className="chocode-field !h-11 !w-full !py-0 !text-base md:!h-10 md:!text-sm">
              <option value="featured">Nổi bật</option>
              <option value="best-selling">Bán chạy</option>
              <option value="price-asc">Giá thấp</option>
              <option value="price-desc">Giá cao</option>
              <option value="newest">Mới nhất</option>
            </select>
          </div>
        <div className="ml-auto flex overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--elevation-card)]" role="group" aria-label="Kiểu hiển thị">
          <button type="button" aria-label="Hiển thị dạng lưới" aria-pressed={view === "grid"} onClick={() => setView("grid")} className={`grid size-10 place-items-center transition ${view === "grid" ? "bg-[var(--primary)] text-white" : "text-[var(--muted)] hover:bg-[var(--item-hover)]"}`}><LayoutGrid size={17} /></button>
          <button type="button" aria-label="Hiển thị dạng danh sách" aria-pressed={view === "list"} onClick={() => setView("list")} className={`grid size-10 place-items-center transition ${view === "list" ? "bg-[var(--primary)] text-white" : "text-[var(--muted)] hover:bg-[var(--item-hover)]"}`}><List size={17} /></button>
        </div>
        </div>
      </div>

      <div className={view === "grid" ? "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4" : "flex flex-col gap-3"}>
        {pageItems.map((p) => (
          <Link key={p.id} href={`/store/${p.slug}`} className={`chocode-card group overflow-hidden ${view === "list" ? "sm:flex" : "flex flex-col"}`}>
            <div className={`relative shrink-0 overflow-hidden bg-[var(--secondary)] ${view === "list" ? "aspect-[16/10] sm:aspect-auto sm:w-64" : "aspect-[16/10]"}`}>
              {p.cover_image_url ? <img src={p.cover_image_url} alt="" width={720} height={450} loading="lazy" className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]" /> : <div className="grid size-full place-items-center bg-[var(--primary-light)]"><span className="text-4xl font-black text-[var(--primary)]">GZ</span></div>}
              {p.is_featured && <span className="absolute left-2 top-2 rounded-lg bg-black/85 px-2 py-1 text-[11px] font-bold text-white shadow">HOT</span>}
              {p.discount_percent > 0 && <span className="absolute right-2 top-2 rounded-lg bg-[var(--danger)] px-2 py-1 text-[11px] font-bold text-white shadow">-{p.discount_percent}%</span>}
            </div>
            <div className="flex min-w-0 flex-1 flex-col p-4">
              <div className="flex items-center justify-between gap-2">
                <b className="text-lg font-black text-[var(--foreground)]">{money(finalPrice(p))}</b>
                {p.discount_percent > 0 && <del className="text-xs font-medium text-[var(--muted)]">{money(p.price_vnd)}</del>}
              </div>
              <h3 className="mt-1.5 line-clamp-2 min-h-10 text-sm font-bold leading-5 text-[var(--foreground)] [text-wrap:pretty]">{p.title}</h3>
              <p className="mt-1 line-clamp-2 min-h-10 text-xs leading-5 text-[var(--muted)]">{p.description}</p>
              <p className="mt-2 flex items-center gap-2 text-xs text-[var(--muted)]">
                <span className="chocode-badge !text-[10px]">{categoryLabels[p.category] ?? p.category}</span>
                {p.stock_count !== null && <span>{p.stock_count > 0 ? `Còn hàng · Còn ${p.stock_count}` : "Hết hàng"}</span>}
              </p>
              <span className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-xs font-bold text-[var(--foreground)] transition group-hover:border-[var(--border-focus)] group-hover:bg-[var(--button-hover)]"><ShoppingBag size={14} /> Mua ngay</span>
            </div>
          </Link>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[var(--muted)]">Hiển thị {rangeStart}–{rangeEnd} trong tổng số {visible.length} sản phẩm</p>
        <div className="flex items-center gap-1.5" role="group" aria-label="Phân trang">
          <button type="button" aria-label="Trang trước" disabled={safePage === 1} onClick={() => setPage(safePage - 1)} className="grid size-9 place-items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] shadow-[var(--elevation-card)] transition enabled:hover:bg-[var(--button-hover)] disabled:opacity-40"><ChevronLeft size={17} /></button>
          {Array.from({ length: pageCount }).map((_, i) => (
            <button key={i} type="button" aria-label={`Trang ${i + 1}`} aria-current={safePage === i + 1 ? "page" : undefined} onClick={() => setPage(i + 1)} className={`grid size-9 place-items-center rounded-xl border text-sm font-bold shadow-[var(--elevation-card)] transition ${safePage === i + 1 ? "border-[var(--primary)] bg-[var(--primary)] text-white" : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--button-hover)]"}`}>{i + 1}</button>
          ))}
          <button type="button" aria-label="Trang sau" disabled={safePage === pageCount} onClick={() => setPage(safePage + 1)} className="grid size-9 place-items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] shadow-[var(--elevation-card)] transition enabled:hover:bg-[var(--button-hover)] disabled:opacity-40"><ChevronRight size={17} /></button>
        </div>
      </div>
    </div>
  );
}
