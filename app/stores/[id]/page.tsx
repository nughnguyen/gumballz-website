"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Eye, MessageCircle, ShoppingBag, Store } from "lucide-react";
import { useLang, t, tf, type Lang } from "@/app/components/language";

type Product = { id: string; title: string; slug: string; category: string; description: string; cover_image_url: string | null; price_vnd: number; discount_percent: number; tags: string[]; stock_count: number | null; view_count: number; sales_count: number };

const money = (n: number, lang: Lang) => n === 0 ? t(lang, "myshop.free") : `${new Intl.NumberFormat("vi-VN").format(n)} ₫`;
const finalPrice = (p: Product) => p.discount_percent > 0 ? Math.round(p.price_vnd * (100 - p.discount_percent) / 100) : p.price_vnd;

export default function PublicStorePage({ params }: { params: Promise<{ id: string }> }) {
  const lang = useLang();
  const [storeId, setStoreId] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    void params.then((p) => { if (alive) setStoreId(p.id); });
    return () => { alive = false; };
  }, [params]);

  useEffect(() => {
    let mounted = true;
    fetch("/api/products", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => { if (mounted && d.success) setProducts(d.data as Product[]); })
      .catch(() => {})
      .finally(() => { if (mounted) setLoaded(true); });
    return () => { mounted = false; };
  }, []);

  if (storeId === null) return <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6"><div className="chocode-card animate-pulse p-10">{t(lang,"myshop.loadingStore")}</div></main>;

  // GumballZ hiện chỉ có gian hàng chính thức; mã khác chưa có dữ liệu thật.
  if (storeId !== "gumballz") {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
        <div className="chocode-card p-10 text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]"><Store size={30} /></span>
          <h1 className="mt-5 text-2xl font-black text-[var(--foreground)]">{t(lang,"myshop.storeNotFound")}</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">{tf(lang,"myshop.storeNotFoundDesc",{id:storeId})}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/stores/gumballz" className="chocode-btn text-sm">{t(lang,"myshop.viewGumballz")}</Link>
            <Link href="/store" className="chocode-btn-secondary chocode-btn text-sm">{t(lang,"myshop.openStore")}</Link>
          </div>
        </div>
      </main>
    );
  }

  const totalViews = products.reduce((n, p) => n + (p.view_count || 0), 0);
  const totalSold = products.reduce((n, p) => n + (p.sales_count || 0), 0);

  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6">
      <section aria-label={t(lang, "myshop.storeInfoAria")} className="chocode-card p-5 sm:p-7">
        <div className="flex flex-wrap items-start gap-4">
          <span className="grid size-20 shrink-0 place-items-center rounded-2xl bg-[var(--primary)] text-3xl font-black text-white">G</span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-black text-[var(--foreground)]">GumballZ Hub</h1>
              <span className="rounded-full bg-[var(--primary-light)] px-2.5 py-1 text-[11px] font-black text-[var(--primary)]">{t(lang,"myshop.official")}</span>
            </div>
            <p className="mt-1 text-sm text-[var(--muted)]">{t(lang,"myshop.storeDesc")}</p>
            <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-bold text-[var(--foreground)]">
              <span className="inline-flex items-center gap-1.5"><Eye size={15} className="text-[var(--muted)]" /> {tf(lang,"myshop.views",{n:new Intl.NumberFormat("vi-VN").format(totalViews)})}</span>
              <span className="inline-flex items-center gap-1.5"><ShoppingBag size={15} className="text-[var(--muted)]" /> {tf(lang,"myshop.soldCount",{n:new Intl.NumberFormat("vi-VN").format(totalSold)})}</span>
              <span className="inline-flex items-center gap-1.5"><Store size={15} className="text-[var(--muted)]" /> {tf(lang,"myshop.productCount",{n:products.length})}</span>
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/contact" className="chocode-btn text-sm"><MessageCircle size={16} /> {t(lang,"myshop.messageSeller")}</Link>
              <Link href="/store" className="chocode-btn-secondary chocode-btn text-sm">{t(lang,"myshop.viewStore")} <ArrowRight size={15} /></Link>
            </div>
          </div>
        </div>
      </section>

      <section aria-label={t(lang,"myshop.storeProducts")}>
        <div className="mb-4 flex items-baseline gap-2.5">
          <h2 className="text-lg font-semibold text-[var(--foreground)]">{t(lang,"myshop.storeProducts")}</h2>
          <span className="text-sm tabular-nums text-[var(--muted)]">({loaded ? tf(lang,"myshop.productCount",{n:products.length}) : "…"})</span>
        </div>
        {!loaded ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="animate-pulse rounded-2xl bg-[var(--surface)] p-4 shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)]"><div className="aspect-[16/10] rounded-xl bg-[var(--skeleton)]" /><div className="mt-3 h-5 w-2/3 rounded bg-[var(--skeleton)]" /></div>)}</div>
        ) : products.length === 0 ? (
          <div className="chocode-card p-10 text-center text-sm font-semibold text-[var(--muted)]">{t(lang,"myshop.storeEmpty")}</div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {products.map((p) => (
              <article key={p.id} className="chocode-card group flex flex-col overflow-hidden">
                <Link href={`/store/${p.slug}`} className="relative block aspect-[16/10] overflow-hidden bg-[var(--secondary)]">
                  {p.cover_image_url ? <Image src={p.cover_image_url} alt={p.title} fill sizes="(max-width: 768px) 100vw, 25vw" className="object-cover transition-transform duration-300 group-hover:scale-105" /> : <span className="grid h-full place-items-center text-[var(--muted)]"><Store size={32} /></span>}
                  {p.tags?.includes("HOT") && <span className="absolute left-2 top-2 rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-black text-white">HOT</span>}
                </Link>
                <div className="flex flex-1 flex-col p-4">
                  <p className="text-lg font-black text-[var(--foreground)]">{money(finalPrice(p), lang)}</p>
                  <h3 className="mt-1 line-clamp-2 min-h-10 text-sm font-bold leading-5 text-[var(--foreground)]"><Link href={`/store/${p.slug}`} className="hover:text-[var(--primary)]">{p.title}</Link></h3>
                  <p className="mt-2 text-xs font-semibold text-[var(--muted)]">{tf(lang,"myshop.soldBy",{n:p.sales_count || 0})}</p>
                  <Link href={`/store/${p.slug}`} className="chocode-btn mt-3 w-full justify-center !py-2.5 text-sm">{t(lang,"myshop.buyNow")}</Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
