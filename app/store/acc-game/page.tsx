"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Flame, Gamepad2, Swords } from "lucide-react";
import { fetchCmsSettings, type CmsGameType } from "@/app/lib/cms";
import { t, tf, useLang } from "@/app/components/language";

type Category={id:string;slug:string;title:string;description:string;cover_image_url:string|null;game:"free_fire"|"lien_quan"};
type Offer={id:string;slug:string;title:string;description:string;banner_image_url:string|null;price_vnd:number;stock_count:number|null};

// Loại game THẬT — chỉ 2 giá trị mà API /api/external-accounts/categories
// trả về (cột game của bảng external_game_account_categories, xem type
// Category ở trên): free_fire (Free Fire) và lien_quan (Liên Quân). Loại
// nào chưa có danh mục trong dữ liệu thì không hiện trong bộ chọn.
const GAME_LABELS: Record<string, string> = { free_fire: "Free Fire", lien_quan: "Liên Quân" };
const gameLabel = (game: string, cmsTypes: CmsGameType[]) =>
  cmsTypes.find((t) => t.id === game)?.label || GAME_LABELS[game] || game;
const GAME_ICONS: Record<string, typeof Gamepad2> = { free_fire: Flame, lien_quan: Swords };
const money = (n: number) => `${new Intl.NumberFormat("vi-VN").format(n)} ₫`;

export default function IndividualAccountShop(){
  const lang = useLang();
  const [items,setItems]=useState<Category[]>([]);const [offers,setOffers]=useState<Offer[]>([]);const [loading,setLoading]=useState(true);
  const [gameFilter,setGameFilter]=useState<string>("all");
  const [cmsGameTypes,setCmsGameTypes]=useState<CmsGameType[]>([]);
  useEffect(()=>{Promise.all([fetch("/api/external-accounts/categories",{cache:"no-store"}).then(r=>r.json()),fetch("/api/game-accounts/offers?type=individual&page=1",{cache:"no-store"}).then(r=>r.json()),fetchCmsSettings(["cms_game_accounts"])]).then(([c,o,cms])=>{if(c.success)setItems(c.data||[]);if(o.success)setOffers(o.data||[]);const raw=cms["cms_game_accounts"] as {gameTypes?:unknown}|undefined;if(raw&&Array.isArray(raw.gameTypes))setCmsGameTypes(raw.gameTypes as CmsGameType[])}).finally(()=>setLoading(false))},[]);
  // Loại game có dữ liệu thật, theo thứ tự CMS (nếu admin đã lưu) rồi tới
  // loại chưa có trong CMS theo thứ tự xuất hiện trong dữ liệu; loại bị
  // CMS ẩn (visible=false) thì không hiện. Loại chỉ có trong CMS mà không
  // có dữ liệu thật thì không hiện.
  const visibleGames = useMemo(() => {
    const real: string[] = [];
    for (const item of items) if (!real.includes(item.game)) real.push(item.game);
    const cmsOrder = cmsGameTypes.map((t) => t.id);
    const ordered = [...real].sort((a, b) => {
      const ia = cmsOrder.indexOf(a); const ib = cmsOrder.indexOf(b);
      if (ia === -1 && ib === -1) return 0;
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });
    return ordered.filter((g) => cmsGameTypes.find((t) => t.id === g)?.visible !== false);
  }, [items, cmsGameTypes]);
  const shownItems = gameFilter === "all" ? items : items.filter((item) => item.game === gameFilter);
  const countFor = (g: string) => items.filter((i) => i.game === g).length;
  return (
    <main className="min-h-screen bg-[var(--background)] px-5 pb-20 pt-6 text-[var(--foreground)] md:px-10">
      <div className="mx-auto max-w-7xl">
        {/* Hero showroom: nền trời sao + sao băng, tiêu đề shimmer, số liệu
            thật dạng chip kính; cụm art phải chỉ hiện ≥1024px. */}
        <header className="night-sky fx-bg-stars relative mt-5 overflow-hidden rounded-3xl border border-[var(--border-strong)] shadow-[var(--elevation-card)]">
          <span aria-hidden className="meteor" style={{ right: "24%", animationDelay: ".8s" }} />
          <span aria-hidden className="meteor" style={{ right: "52%", animationDelay: "2.6s" }} />
          <span aria-hidden className="fx-star" style={{ top: "16%", right: "10%", fontSize: 14, animationDelay: ".4s" }} />
          <span aria-hidden className="fx-star" style={{ top: "64%", right: "34%", fontSize: 10, animationDelay: "1.5s" }} />
          <div className="stagger relative grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-10">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-3 py-1 text-xs font-black uppercase tracking-wide text-white shadow-[var(--elevation-card)]"><Gamepad2 size={13} /> {t(lang, "gameacc.individual.badge")}</p>
              <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl"><span className="fx-shimmer">{t(lang, "gameacc.individual.title")}</span></h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">{t(lang, "gameacc.individual.sub")}</p>
              <dl className="mt-6 flex flex-wrap gap-3">
                <div className="fx-lift rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 shadow-[var(--elevation-card)]"><dt className="text-xs font-bold text-[var(--muted)]">{t(lang, "gameacc.statCats")}</dt><dd className="mt-0.5 text-xl font-black tabular-nums text-[var(--primary)]">{loading ? "…" : items.length}</dd></div>
                <div className="fx-lift rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 shadow-[var(--elevation-card)]"><dt className="text-xs font-bold text-[var(--muted)]">{t(lang, "gameacc.statIndividual")}</dt><dd className="mt-0.5 text-xl font-black tabular-nums text-[var(--primary)]">{loading ? "…" : offers.length}</dd></div>
                <div className="fx-lift rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 shadow-[var(--elevation-card)]"><dt className="text-xs font-bold text-[var(--muted)]">{t(lang, "gameacc.statGames")}</dt><dd className="mt-0.5 text-xl font-black tabular-nums text-[var(--primary)]">{loading ? "…" : visibleGames.length}</dd></div>
              </dl>
            </div>
            <div aria-hidden className="relative hidden h-48 w-60 lg:block">
              <div className="fx-lift absolute right-4 top-2 grid size-28 place-items-center rounded-3xl bg-gradient-to-br from-[#0077B6] to-[#00B4D8] text-white shadow-[var(--elevation-card-hover)] ring-1 ring-white/30"><Gamepad2 size={52} /></div>
              <div className="absolute bottom-6 left-0 grid size-14 place-items-center rounded-2xl bg-[var(--surface)] text-[#f97316] shadow-[var(--elevation-card)] ring-1 ring-[var(--border-strong)]" style={{ animation: "hero-fade .6s .15s ease both" }}><Flame size={26} /></div>
              <div className="absolute bottom-0 right-10 grid size-14 place-items-center rounded-2xl bg-[var(--surface)] text-[var(--primary)] shadow-[var(--elevation-card)] ring-1 ring-[var(--border-strong)]" style={{ animation: "hero-fade .6s .3s ease both" }}><Swords size={26} /></div>
            </div>
          </div>
        </header>
        {loading ? (
          <div className="mt-7 grid gap-3 sm:grid-cols-3" role="status" aria-label={t(lang, "gameacc.loadingCats")}>
            {Array.from({ length: 3 }, (_, i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-[var(--skeleton)]" />)}
          </div>
        ) : (
          <>
            {/* Bộ chọn loại game: 3 ô lớn (Tất cả + từng game thật), kèm số danh mục thật. */}
            {visibleGames.length > 0 && (
              <section aria-label={t(lang, "gameacc.pickGame")} className="mt-7">
                <h2 className="text-xs font-black uppercase tracking-widest text-[var(--muted)]">{t(lang, "gameacc.pickGame")}</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-3" role="group" aria-label={t(lang, "gameacc.pickGame")}>
                  <button
                    type="button"
                    onClick={() => setGameFilter("all")}
                    aria-pressed={gameFilter === "all"}
                    className={`fx-press flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors ${gameFilter === "all" ? "border-[var(--primary)] bg-[var(--primary)] text-white shadow-[var(--elevation-card-hover)]" : "border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--elevation-card)] hover:border-[var(--border-focus)]"}`}
                  >
                    <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${gameFilter === "all" ? "bg-white/15 text-white" : "bg-[var(--primary-light)] text-[var(--primary)]"}`}><Gamepad2 size={22} /></span>
                    <span className="min-w-0"><b className="block truncate text-base font-black">{t(lang, "gameacc.allGames")}</b><span className={`block text-xs font-bold ${gameFilter === "all" ? "text-white/75" : "text-[var(--muted)]"}`}>{tf(lang, "gameacc.catsCount", { n: items.length })}</span></span>
                  </button>
                  {visibleGames.map((g) => {
                    const Icon = GAME_ICONS[g] ?? Gamepad2;
                    const active = gameFilter === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGameFilter(g)}
                        aria-pressed={active}
                        className={`fx-press flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors ${active ? "border-[var(--primary)] bg-[var(--primary)] text-white shadow-[var(--elevation-card-hover)]" : "border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--elevation-card)] hover:border-[var(--border-focus)]"}`}
                      >
                        <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${active ? "bg-white/15 text-white" : "bg-[var(--primary-light)] text-[var(--primary)]"}`}><Icon size={22} /></span>
                        <span className="min-w-0"><b className="block truncate text-base font-black">{gameLabel(g, cmsGameTypes)}</b><span className={`block text-xs font-bold ${active ? "text-white/75" : "text-[var(--muted)]"}`}>{tf(lang, "gameacc.catsCount", { n: countFor(g) })}</span></span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
            {/* Danh mục: lưới thẻ ảnh. */}
            {items.length > 0 && (
              <section className="mt-9">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <h2 className="text-2xl font-black text-[var(--foreground)]">{t(lang, "gameacc.catsTitle")}</h2>
                  <p className="text-sm font-bold text-[var(--muted)]">{tf(lang, "gameacc.catsCount", { n: shownItems.length })}</p>
                </div>
                {shownItems.length > 0 ? (
                  <div className="stagger mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {shownItems.map((item) => (
                      <Link key={item.id} href={`/store/acc-game/nguon/${item.slug}`} className="chocode-card group overflow-hidden">
                        <div className="aspect-[16/9] bg-[var(--background)]">
                          {item.cover_image_url ? (
                            <img src={item.cover_image_url} alt={item.title} className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none" />
                          ) : (
                            <div className="grid size-full place-items-center"><Gamepad2 size={44} className="text-[var(--primary)]" /></div>
                          )}
                        </div>
                        <div className="p-5">
                          <span className="rounded-full bg-[var(--primary-light)] px-3 py-1 text-[10px] font-black uppercase tracking-wide text-[var(--primary)]">{gameLabel(item.game, cmsGameTypes)}</span>
                          <h3 className="mt-2 text-xl font-black text-[var(--foreground)]">{item.title}</h3>
                          <p className="mt-2 line-clamp-3 min-h-12 text-sm leading-6 text-[var(--muted)]">{item.description}</p>
                          <span className="mt-4 inline-flex items-center gap-2 text-sm font-black text-[var(--primary)]">{t(lang, "gameacc.viewAccounts")} <ArrowRight size={16} /></span>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 text-center text-sm font-bold text-[var(--muted)]">{t(lang, "gameacc.noCatForGame")}</p>
                )}
              </section>
            )}
            {/* Acc đăng bán riêng: danh sách hàng ngang (khác lưới danh mục phía trên). */}
            {offers.length > 0 && (
              <section className="mt-9">
                <h2 className="text-2xl font-black text-[var(--foreground)]">{t(lang, "gameacc.individualOffers")}</h2>
                <div className="stagger mt-4 flex flex-col gap-3">
                  {offers.map((item) => (
                    <article key={item.id} className="chocode-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                      <div className="aspect-[16/9] w-full shrink-0 overflow-hidden rounded-xl bg-[var(--background)] sm:aspect-[16/10] sm:w-44">
                        {item.banner_image_url ? (
                          <img src={item.banner_image_url} alt={item.title} className="size-full object-cover" />
                        ) : (
                          <div className="grid size-full place-items-center"><Gamepad2 size={28} className="text-[var(--primary)]" /></div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-lg font-black text-[var(--foreground)]">{item.title}</h3>
                        <p className="mt-1 line-clamp-2 text-sm leading-6 text-[var(--muted)]">{item.description}</p>
                        {item.stock_count != null && <p className="mt-1 text-xs font-bold text-[var(--muted)]">{tf(lang, "gameacc.leftN", { n: item.stock_count })}</p>}
                      </div>
                      <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-center">
                        <b className="text-xl font-black text-[var(--primary)]">{money(item.price_vnd)}</b>
                        <Link className="chocode-btn-secondary fx-press" href={`/store/acc-game/${item.slug}`}>{t(lang, "gameacc.viewDetail")} <ArrowRight size={15} /></Link>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}
            {!items.length && !offers.length && (
              <div className="mt-7 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-9 text-center shadow-[var(--elevation-card)]">
                <Gamepad2 size={32} className="mx-auto text-[var(--primary)]" />
                <p className="mt-3 font-bold">{t(lang, "gameacc.noCats")}</p>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
