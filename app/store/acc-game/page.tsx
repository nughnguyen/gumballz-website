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
// Logo mặc định theo game (file local trong public/game-logos/): chỉ dùng
// khi admin chưa dán logoUrl trong CMS — CMS vẫn ưu tiên cao nhất.
const DEFAULT_GAME_LOGOS: Record<string, string> = { free_fire: "/game-logos/free-fire.svg", lien_quan: "/game-logos/arena-of-valor.png" };
const gameLogoUrl = (game: string, cmsTypes: CmsGameType[]) =>
  cmsTypes.find((t) => t.id === game)?.logoUrl || DEFAULT_GAME_LOGOS[game] || "";
const gameCoverUrl = (game: string, cmsTypes: CmsGameType[]) =>
  cmsTypes.find((t) => t.id === game)?.coverUrl || "";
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
        {/* Hero: nền trời sao (sáng xanh nhạt / tối xanh đậm theo theme) với
            tiêu đề + mô tả bên trái, các game đang bán (logo thật từ CMS,
            kèm số danh mục thật) bên phải; dải số liệu gọn thành 1 thanh
            duy nhất có vạch chia, thay cho 3 ô số liệu rời như trước. */}
        <header className="night-sky fx-bg-stars relative mt-5 overflow-hidden rounded-3xl border border-[var(--border-strong)] shadow-[var(--elevation-card)]">
          <span aria-hidden className="meteor" style={{ right: "24%", animationDelay: ".8s" }} />
          <span aria-hidden className="meteor" style={{ right: "52%", animationDelay: "2.6s" }} />
          <span aria-hidden className="fx-star" style={{ top: "16%", right: "10%", fontSize: 14, animationDelay: ".4s" }} />
          <span aria-hidden className="fx-star" style={{ top: "64%", right: "34%", fontSize: 10, animationDelay: "1.5s" }} />
          <div className="stagger relative p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div className="min-w-0 max-w-2xl">
                <p className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-3 py-1 text-xs font-black uppercase tracking-wide text-white shadow-[var(--elevation-card)]"><Gamepad2 size={13} /> {t(lang, "gameacc.individual.badge")}</p>
                <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]"><span className="fx-shimmer">{t(lang, "gameacc.individual.title")}</span></h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">{t(lang, "gameacc.individual.sub")}</p>
              </div>
              {visibleGames.length > 0 && (
                <div className="flex shrink-0 flex-wrap gap-2 lg:flex-col" aria-label={t(lang, "gameacc.pickGame")}>
                  {visibleGames.map((g) => {
                    const Icon = GAME_ICONS[g] ?? Gamepad2;
                    const logo = gameLogoUrl(g, cmsGameTypes);
                    return (
                      <div key={g} className="fx-lift flex items-center gap-2.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 shadow-[var(--elevation-card)]">
                        {logo ? (
                          <img src={logo} alt="" className="h-8 w-auto max-w-[120px] shrink-0 rounded-lg bg-white object-contain" />
                        ) : (
                          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[var(--primary-light)] text-[var(--primary)]"><Icon size={18} aria-hidden="true" /></span>
                        )}
                        <span className="min-w-0"><b className="block truncate text-sm font-black text-[var(--foreground)]">{gameLabel(g, cmsGameTypes)}</b><span className="block text-xs font-bold text-[var(--muted)]">{tf(lang, "gameacc.catsCount", { n: countFor(g) })}</span></span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <dl className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 shadow-[var(--elevation-card)]">
              <div className="flex items-baseline gap-1.5"><dd className="text-lg font-black tabular-nums text-[var(--primary)]">{loading ? "…" : items.length}</dd><dt className="text-xs font-bold text-[var(--muted)]">{t(lang, "gameacc.statCats")}</dt></div>
              <span aria-hidden className="hidden h-4 w-px bg-[var(--border-strong)] sm:block" />
              <div className="flex items-baseline gap-1.5"><dd className="text-lg font-black tabular-nums text-[var(--primary)]">{loading ? "…" : offers.length}</dd><dt className="text-xs font-bold text-[var(--muted)]">{t(lang, "gameacc.statIndividual")}</dt></div>
              <span aria-hidden className="hidden h-4 w-px bg-[var(--border-strong)] sm:block" />
              <div className="flex items-baseline gap-1.5"><dd className="text-lg font-black tabular-nums text-[var(--primary)]">{loading ? "…" : visibleGames.length}</dd><dt className="text-xs font-bold text-[var(--muted)]">{t(lang, "gameacc.statGames")}</dt></div>
            </dl>
          </div>
        </header>
        {loading ? (
          <div role="status" aria-label={t(lang, "gameacc.loadingCats")}>
            <div className="mt-7 flex flex-wrap gap-2">
              {Array.from({ length: 3 }, (_, i) => <div key={i} className="h-9 w-32 animate-pulse rounded-full bg-[var(--skeleton)]" />)}
            </div>
            <div className="mt-9 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 3 }, (_, i) => <div key={i} className="overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--elevation-card)]"><div className="aspect-[16/10] animate-pulse bg-[var(--skeleton)]" /><div className="space-y-2 p-4"><div className="h-5 w-2/3 animate-pulse rounded-lg bg-[var(--skeleton)]" /><div className="h-4 w-full animate-pulse rounded-lg bg-[var(--skeleton)]" /></div></div>)}
            </div>
          </div>
        ) : (
          <>
            {/* Bộ chọn loại game: hàng pill nhỏ kiểu Chocode (Tất cả + từng game thật), kèm số danh mục thật. */}
            {visibleGames.length > 0 && (
              <section aria-label={t(lang, "gameacc.pickGame")} className="mt-7">
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t(lang, "gameacc.pickGame")}>
                  <button
                    type="button"
                    onClick={() => setGameFilter("all")}
                    aria-pressed={gameFilter === "all"}
                    className={`fx-press inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-bold transition-colors ${gameFilter === "all" ? "border-[var(--primary)] bg-[var(--primary)] text-white shadow-[var(--elevation-card)]" : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--border-focus)] hover:text-[var(--foreground)]"}`}
                  >
                    <Gamepad2 size={16} aria-hidden="true" />
                    <span className="whitespace-nowrap">{t(lang, "gameacc.allGames")}</span>
                    <span className={`text-xs font-bold tabular-nums ${gameFilter === "all" ? "text-white/75" : "text-[var(--muted)]"}`}>({items.length})</span>
                  </button>
                  {visibleGames.map((g) => {
                    const Icon = GAME_ICONS[g] ?? Gamepad2;
                    const active = gameFilter === g;
                    const logo = gameLogoUrl(g, cmsGameTypes);
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGameFilter(g)}
                        aria-pressed={active}
                        className={`fx-press inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-bold transition-colors ${active ? "border-[var(--primary)] bg-[var(--primary)] text-white shadow-[var(--elevation-card)]" : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--border-focus)] hover:text-[var(--foreground)]"}`}
                      >
                        {logo ? (
                          <img src={logo} alt="" className="h-[18px] w-auto max-w-[64px] shrink-0 rounded bg-white object-contain" />
                        ) : (
                          <Icon size={16} aria-hidden="true" />
                        )}
                        <span className="whitespace-nowrap">{gameLabel(g, cmsGameTypes)}</span>
                        <span className={`text-xs font-bold tabular-nums ${active ? "text-white/75" : "text-[var(--muted)]"}`}>({countFor(g)})</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
            {/* Danh mục: lưới thẻ — nhãn game nổi trên ảnh bìa, chân thẻ tách
                riêng bằng vạch kẻ (tên game trái, nút xem phải). */}
            {items.length > 0 && (
              <section className="mt-10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-2xl font-black text-[var(--foreground)]">{t(lang, "gameacc.catsTitle")}</h2>
                  <span className="rounded-full bg-[var(--secondary)] px-3 py-1 text-xs font-black tabular-nums text-[var(--foreground)]">{tf(lang, "gameacc.catsCount", { n: shownItems.length })}</span>
                </div>
                {shownItems.length > 0 ? (
                  <div className="stagger mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {shownItems.map((item) => {
                      // Ảnh bìa: ảnh riêng của danh mục, rồi tới ảnh bìa của game (admin dán
                      // trong /admin/content), cuối cùng là icon mặc định như trước.
                      const cover = item.cover_image_url || gameCoverUrl(item.game, cmsGameTypes) || null;
                      return (
                      <Link key={item.id} href={`/store/acc-game/nguon/${item.slug}`} className="hub-card group flex flex-col overflow-hidden">
                        <div className="relative aspect-[16/10] overflow-hidden bg-[var(--background)]">
                          {cover ? (
                            <img src={cover} alt={item.title} className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none" />
                          ) : (
                            <div className="grid size-full place-items-center"><Gamepad2 size={44} className="text-[var(--primary)]" /></div>
                          )}
                          <span aria-hidden className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/25 to-transparent" />
                          <span className="absolute left-3 top-3 inline-flex max-w-[calc(100%-1.5rem)] items-center truncate rounded-lg bg-[var(--surface)] px-2.5 py-1 text-[11px] font-black uppercase tracking-wide text-[var(--foreground)] shadow-[var(--elevation-card)]">{gameLabel(item.game, cmsGameTypes)}</span>
                        </div>
                        <div className="flex flex-1 flex-col p-4">
                          <h3 className="text-lg font-black leading-snug text-[var(--foreground)]">{item.title}</h3>
                          <p className="mt-1.5 line-clamp-2 min-h-10 text-sm leading-5 text-[var(--muted)]">{item.description}</p>
                          <span className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-strong)] pt-3 text-sm font-black text-[var(--primary)]">{t(lang, "gameacc.viewAccounts")} <ArrowRight size={16} aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-0.5" /></span>
                        </div>
                      </Link>
                      );
                    })}
                  </div>
                ) : (
                  <p className="mt-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 text-center text-sm font-bold text-[var(--muted)]">{t(lang, "gameacc.noCatForGame")}</p>
                )}
              </section>
            )}
            {/* Acc đăng bán riêng: từ danh sách hàng ngang chuyển thành lưới
                thẻ giống danh mục — ảnh trên, giá + nút xem chi tiết dưới,
                chip "Còn n acc" nổi trên ảnh khi có số lượng thật. */}
            {offers.length > 0 && (
              <section className="mt-10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-2xl font-black text-[var(--foreground)]">{t(lang, "gameacc.individualOffers")}</h2>
                  <span className="rounded-full bg-[var(--secondary)] px-3 py-1 text-xs font-black tabular-nums text-[var(--foreground)]">{offers.length}</span>
                </div>
                <div className="stagger mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {offers.map((item) => (
                    <article key={item.id} className="hub-card group flex flex-col overflow-hidden">
                      <div className="relative aspect-[16/10] overflow-hidden bg-[var(--background)]">
                        {item.banner_image_url ? (
                          <img src={item.banner_image_url} alt={item.title} className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none" />
                        ) : (
                          <div className="grid size-full place-items-center"><Gamepad2 size={40} className="text-[var(--primary)]" /></div>
                        )}
                        {item.stock_count != null && <span className="absolute left-3 top-3 inline-flex items-center rounded-lg bg-[var(--surface)] px-2.5 py-1 text-[11px] font-black text-[var(--foreground)] shadow-[var(--elevation-card)]">{tf(lang, "gameacc.leftN", { n: item.stock_count })}</span>}
                      </div>
                      <div className="flex flex-1 flex-col p-4">
                        <h3 className="text-base font-black leading-snug text-[var(--foreground)]"><Link href={`/store/acc-game/${item.slug}`} className="outline-none focus-visible:underline focus-visible:underline-offset-2">{item.title}</Link></h3>
                        <p className="mt-1.5 line-clamp-2 min-h-10 flex-1 text-sm leading-5 text-[var(--muted)]">{item.description}</p>
                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-strong)] pt-3">
                          <b className="text-lg font-black tabular-nums text-[var(--primary)]">{money(item.price_vnd)}</b>
                          <Link className="hub-btn-secondary fx-press !px-3 !py-1.5 !text-xs" href={`/store/acc-game/${item.slug}`}>{t(lang, "gameacc.viewDetail")} <ArrowRight size={14} /></Link>
                        </div>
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
