"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BarChart3, Package, Plus, Store } from "lucide-react";
import { useToast } from "../components/Toast";
import AddProductDialog from "../components/AddProductDialog";
import { useLang, t } from "@/app/components/language";

export default function MyShopPage() {
  const lang = useLang();
  const { toast } = useToast();
  const STATS = [
    { label: t(lang, "myshop.revenue"), value: "0₫" },
    { label: t(lang, "myshop.sold"), value: "0" },
    { label: t(lang, "myshop.products"), value: "0" },
    { label: t(lang, "myshop.availableBalance"), value: "0₫" },
  ];
  const [tab, setTab] = useState<"products" | "orders">("products");
  const [dialogOpen, setDialogOpen] = useState(false);

  const months = useMemo(() => {
    const now = new Date();
    const out: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      out.push(lang === "en" ? `${d.toLocaleString("en-US", { month: "short" })} '${String(d.getFullYear()).slice(2)}` : `T${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}`);
    }
    return out;
  }, [lang]);

  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-black text-[var(--foreground)] sm:text-3xl">{t(lang,"myshop.title")}</h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-[var(--muted)]">
            {t(lang,"myshop.subtitle")}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link href="/store" className="neo-button-secondary h-11">
            <Store size={17} /> {t(lang,"myshop.viewShop")}
          </Link>
          <button
            type="button"
            onClick={() => setDialogOpen(true)}
            className="neo-button h-11"
          >
            <Plus size={17} /> {t(lang,"myshop.addProduct")}
          </button>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-label={t(lang,"myshop.revenue6m")} className="chocode-card p-5">
          <div className="flex items-center gap-2">
            <BarChart3 size={18} className="text-[var(--primary)]" />
            <h2 className="text-sm font-black text-[var(--foreground)]">{t(lang,"myshop.revenue6m")}</h2>
          </div>
          <div className="mt-6 flex h-40 items-end gap-3" role="img" aria-label={t(lang,"myshop.chartAria")}>
            {months.map((m) => (
              <div key={m} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-[11px] font-bold text-[var(--muted)]">0₫</span>
                <div className="h-24 w-full max-w-10 rounded-t-lg border border-dashed border-[var(--border-strong)] bg-[var(--background)]" />
                <span className="text-[11px] font-bold text-[var(--muted)]">{m}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-[var(--muted)]">{t(lang,"myshop.noRevenue")}</p>
        </section>

        <section aria-label={t(lang, "myshop.statsAria")} className="chocode-card p-5">
          <h2 className="text-sm font-black text-[var(--foreground)]">{t(lang,"myshop.stats")}</h2>
          <dl className="mt-4 divide-y divide-[var(--border-strong)]">
            {STATS.map((s) => (
              <div key={s.label} className="flex items-center justify-between py-3.5 first:pt-0 last:pb-0">
                <dt className="text-sm text-[var(--muted)]">{s.label}</dt>
                <dd className="text-base font-black text-[var(--foreground)]">{s.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <section aria-label={t(lang,"myshop.tabsAria")} className="chocode-card p-4 sm:p-5">
        <div className="flex gap-2" role="tablist" aria-label={t(lang,"myshop.tablistAria")}>
          {([
            { key: "products", label: t(lang, "myshop.productsTab") },
            { key: "orders", label: t(lang, "myshop.ordersTab") },
          ] as const).map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={`h-10 rounded-full px-4 text-sm font-bold transition ${
                tab === t.key
                  ? "bg-[var(--primary)] text-white"
                  : "bg-[var(--background)] text-[var(--foreground)] ring-1 ring-[var(--border-strong)] hover:ring-[var(--primary)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex flex-col items-center p-10 text-center sm:p-12">
          <span className="grid size-16 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]">
            {tab === "products" ? <Package size={30} /> : <Store size={30} />}
          </span>
          <h2 className="mt-5 text-xl font-black text-[var(--foreground)]">
            {tab === "products" ? t(lang, "myshop.noProducts") : t(lang, "myshop.noOrders")}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
            {tab === "products"
              ? t(lang, "myshop.noProductsDesc")
              : t(lang, "myshop.noOrdersDesc")}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {tab === "products" ? (
              <>
                <button type="button" onClick={() => setDialogOpen(true)} className="neo-button">
                  <Plus size={17} /> {t(lang,"myshop.listNew")}
                </button>
                <button type="button" onClick={() => setDialogOpen(true)} className="neo-button-secondary">
                  {t(lang,"myshop.listNow")}
                </button>
              </>
            ) : (
              <Link href="/store" className="neo-button">
                <Store size={17} /> {t(lang,"myshop.openStore")} <ArrowRight size={16} />
              </Link>
            )}
          </div>
        </div>
      </section>
      <AddProductDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </main>
  );
}
