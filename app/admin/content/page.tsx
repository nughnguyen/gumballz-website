"use client";

import { useState } from "react";
import { LayoutTemplate, Save } from "lucide-react";
import { CMS_DEFAULTS, type CmsApiPlatform, type CmsCourse, type CmsDocSection, type CmsGameAccounts, type CmsTool } from "@/app/lib/cms";
import { HOME_SLIDES_DATA, API_SLIDES_DATA, FORUM_SLIDES_DATA } from "@/app/components/HeroCarousel";
import { DEFAULT_SIDEBAR } from "@/app/components/Sidebar";
import { DEFAULT_HOME_ACTIONS } from "@/app/components/HomeSearch";
import { useCmsEditor, type CmsContactValue, type CmsEditor, type CmsHeroSet, type CmsHomeActions, type CmsPurchasesMode, type CmsSidebar, type CmsWallet } from "./useCms";
import CarouselEditor from "./editors/CarouselEditor";
import HomeActionsEditor from "./editors/HomeActionsEditor";
import SidebarEditor from "./editors/SidebarEditor";
import ContactEditor from "./editors/ContactEditor";
import PurchasesModeEditor from "./editors/PurchasesModeEditor";
import WalletEditor from "./editors/WalletEditor";
// Editor của Agent 4 — named export, value là MẢNG (không bọc object);
// page unwrap/wrap về đúng hình dạng value lưu DB ({courses}, {tools}, ...).
import { CourseEditor } from "./editors/CourseEditor";
import { ToolEditor } from "./editors/ToolEditor";
import { ApiEditor } from "./editors/ApiEditor";
import { DocsEditor } from "./editors/DocsEditor";
import { GameAccountsEditor } from "./editors/GameAccountsEditor";

type TabId = "carousel" | "rent-apis" | "home-actions" | "sidebar" | "contact" | "purchases" | "wallet" | "catalog" | "game-accounts";
type CarouselSub = "hero" | "hero-api" | "hero-forum";
type CatalogSub = "courses" | "tools" | "docs";

const TABS: { id: TabId; label: string }[] = [
  { id: "carousel", label: "Carousel" },
  { id: "rent-apis", label: "Thuê API" },
  { id: "home-actions", label: "Bạn cần làm gì hôm nay" },
  { id: "sidebar", label: "Danh mục sidebar" },
  { id: "contact", label: "Kênh liên hệ" },
  { id: "purchases", label: "Trang đã mua" },
  { id: "wallet", label: "Ví & rút tiền" },
  { id: "catalog", label: "Khoá học / Tool / Tài liệu" },
  { id: "game-accounts", label: "Tài khoản game" },
];

const CAROUSEL_SUBS: { id: CarouselSub; label: string; keyName: string }[] = [
  { id: "hero", label: "Trang chủ", keyName: "cms_hero" },
  { id: "hero-api", label: "Thuê API", keyName: "cms_hero_api" },
  { id: "hero-forum", label: "Diễn đàn", keyName: "cms_hero_forum" },
];

const CATALOG_SUBS: { id: CatalogSub; label: string; keyName: string }[] = [
  { id: "courses", label: "Khoá học", keyName: "cms_courses" },
  { id: "tools", label: "Thư viện tool", keyName: "cms_tools" },
  { id: "docs", label: "Tài liệu", keyName: "cms_docs" },
];

function SaveBar({ hook, saveLabel = "Lưu" }: { hook: Pick<CmsEditor<unknown>, "loading" | "saving" | "error" | "savedAt" | "save">; saveLabel?: string }) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => void hook.save()} disabled={hook.saving || hook.loading} className="neo-button min-h-10 px-4 py-2 text-sm disabled:opacity-50">
          <Save size={16} />
          {hook.saving ? "Đang lưu…" : saveLabel}
        </button>
        {hook.loading && <span className="text-sm font-bold">Đang tải…</span>}
        {hook.savedAt && !hook.error && <span className="text-sm font-bold text-[var(--success)]">Đã lưu lúc {hook.savedAt}.</span>}
      </div>
      {hook.error && (
        <p role="alert" className="neo-callout neo-callout-warning text-sm font-bold">
          {hook.error}
        </p>
      )}
    </div>
  );
}

function SubTabs<T extends string>({ items, active, onPick }: { items: { id: T; label: string }[]; active: T; onPick: (id: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label="Khu vực con">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={active === item.id}
          onClick={() => onPick(item.id)}
          className={`min-h-9 rounded-xl px-3 py-1.5 text-sm font-bold transition-colors ${
            active === item.id ? "bg-[var(--primary)] text-white shadow-[var(--elevation-card)]" : "bg-[var(--background)] text-[var(--foreground)]/70 hover:bg-[var(--item-hover)]"
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

export default function AdminContent() {
  const [tab, setTab] = useState<TabId>("carousel");
  const [carouselSub, setCarouselSub] = useState<CarouselSub>("hero");
  const [catalogSub, setCatalogSub] = useState<CatalogSub>("courses");
  const [contactNote, setContactNote] = useState("");

  const hero = useCmsEditor<CmsHeroSet>("cms_hero", { slides: HOME_SLIDES_DATA });
  const heroApi = useCmsEditor<CmsHeroSet>("cms_hero_api", { slides: API_SLIDES_DATA });
  const heroForum = useCmsEditor<CmsHeroSet>("cms_hero_forum", { slides: FORUM_SLIDES_DATA });
  const rentApis = useCmsEditor<{ platforms: CmsApiPlatform[] }>("cms_rent_apis", CMS_DEFAULTS.cms_rent_apis);
  const homeActions = useCmsEditor<CmsHomeActions>("cms_home_actions", DEFAULT_HOME_ACTIONS);
  const sidebar = useCmsEditor<CmsSidebar>("cms_sidebar", { groups: DEFAULT_SIDEBAR });
  const purchases = useCmsEditor<CmsPurchasesMode>("cms_purchases_mode", CMS_DEFAULTS.cms_purchases_mode as CmsPurchasesMode);
  const wallet = useCmsEditor<CmsWallet>("cms_wallet", CMS_DEFAULTS.cms_wallet as CmsWallet);
  const courses = useCmsEditor<{ courses: CmsCourse[] }>("cms_courses", CMS_DEFAULTS.cms_courses);
  const tools = useCmsEditor<{ tools: CmsTool[] }>("cms_tools", CMS_DEFAULTS.cms_tools);
  const docs = useCmsEditor<{ sections: CmsDocSection[] }>("cms_docs", CMS_DEFAULTS.cms_docs);
  const gameAccounts = useCmsEditor<CmsGameAccounts>("cms_game_accounts", CMS_DEFAULTS.cms_game_accounts);
  const supportEmail = useCmsEditor("support_email", CMS_DEFAULTS.support_email);
  const discordUrl = useCmsEditor("discord_url", CMS_DEFAULTS.discord_url);
  const telegramUrl = useCmsEditor("telegram_url", CMS_DEFAULTS.telegram_url);
  const zaloUrl = useCmsEditor("zalo_url", CMS_DEFAULTS.zalo_url);

  const settingsMissing = [
    hero,
    heroApi,
    heroForum,
    rentApis,
    homeActions,
    sidebar,
    purchases,
    wallet,
    courses,
    tools,
    docs,
    gameAccounts,
    supportEmail,
    discordUrl,
    telegramUrl,
    zaloUrl,
  ].some((h) => h.settingsMissing);

  const contactValue: CmsContactValue = {
    email: supportEmail.value.email,
    discordUrl: discordUrl.value.url,
    telegramUrl: telegramUrl.value.url,
    zaloUrl: zaloUrl.value.url,
  };

  async function saveContact() {
    setContactNote("");
    await supportEmail.save();
    await discordUrl.save();
    await telegramUrl.save();
    await zaloUrl.save();
    if (!supportEmail.error && !discordUrl.error && !telegramUrl.error && !zaloUrl.error) {
      setContactNote("Đã lưu kênh liên hệ.");
    }
  }

  const carouselHook = carouselSub === "hero" ? hero : carouselSub === "hero-api" ? heroApi : heroForum;
  const carouselKey = CAROUSEL_SUBS.find((s) => s.id === carouselSub)?.keyName ?? "cms_hero";

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <span className="neo-badge">
          <LayoutTemplate size={15} /> NỘI DUNG CMS
        </span>
        <h1 className="mt-3 text-3xl font-black uppercase">Nội dung CMS</h1>
        <p className="mt-2 text-sm font-semibold text-[var(--muted)]">
          Sửa nội dung hiển thị trên web (carousel, sidebar, khoá học, tool, tài liệu…). Mỗi khu vực lưu riêng theo key CMS của nó; nội dung chỉ đổi
          trên web sau khi lưu thành công.
        </p>
      </header>

      {settingsMissing && (
        <p role="alert" className="neo-callout neo-callout-warning text-sm font-bold">
          Bảng site_settings chưa có — chạy file supabase_site_settings_migration.sql trong Supabase dashboard → SQL editor rồi thử lại. Nội dung hiển
          thị trên web vẫn dùng bản cứng cho tới khi lưu thành công.
        </p>
      )}

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Khu vực nội dung">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`min-h-10 rounded-xl px-3 py-2 text-sm font-bold transition-colors ${
              tab === t.id ? "bg-[var(--primary)] text-white shadow-[var(--elevation-card)]" : "bg-[var(--surface)] text-[var(--foreground)]/70 hover:bg-[var(--item-hover)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "carousel" && (
        <section className="neo-card space-y-5 p-5 sm:p-6">
          <h2 className="text-xl font-black">Carousel</h2>
          <SubTabs items={CAROUSEL_SUBS} active={carouselSub} onPick={setCarouselSub} />
          <p className="text-sm font-semibold text-[var(--muted)]">Đang sửa key: {carouselKey}.</p>
          <CarouselEditor value={carouselHook.value} onChange={carouselHook.setValue} />
          <SaveBar hook={carouselHook} saveLabel="Lưu carousel" />
        </section>
      )}

      {tab === "rent-apis" && (
        <section className="neo-card space-y-5 p-5 sm:p-6">
          <h2 className="text-xl font-black">Thuê API</h2>
          <p className="text-sm font-semibold text-[var(--muted)]">Đang sửa key: cms_rent_apis.</p>
          <ApiEditor value={rentApis.value.platforms} onChange={(v) => rentApis.setValue({ platforms: v })} />
          <SaveBar hook={rentApis} saveLabel="Lưu thuê API" />
        </section>
      )}

      {tab === "home-actions" && (
        <section className="neo-card space-y-5 p-5 sm:p-6">
          <h2 className="text-xl font-black">Bạn cần làm gì hôm nay</h2>
          <p className="text-sm font-semibold text-[var(--muted)]">Đang sửa key: cms_home_actions — khối tiêu đề + các chip hành động dưới ô tìm kiếm trang chủ.</p>
          <HomeActionsEditor value={homeActions.value} onChange={homeActions.setValue} />
          <SaveBar hook={homeActions} saveLabel="Lưu khối hành động" />
        </section>
      )}

      {tab === "sidebar" && (
        <section className="neo-card space-y-5 p-5 sm:p-6">
          <h2 className="text-xl font-black">Danh mục sidebar</h2>
          <p className="text-sm font-semibold text-[var(--muted)]">Đang sửa key: cms_sidebar — các nhóm và mục điều hướng trong sidebar.</p>
          <SidebarEditor value={sidebar.value} onChange={sidebar.setValue} />
          <SaveBar hook={sidebar} saveLabel="Lưu sidebar" />
        </section>
      )}

      {tab === "contact" && (
        <section className="neo-card space-y-5 p-5 sm:p-6">
          <h2 className="text-xl font-black">Kênh liên hệ</h2>
          <p className="text-sm font-semibold text-[var(--muted)]">4 key: support_email, discord_url, telegram_url, zalo_url.</p>
          <ContactEditor
            value={contactValue}
            onChange={(v) => {
              supportEmail.setValue({ email: v.email });
              discordUrl.setValue({ url: v.discordUrl });
              telegramUrl.setValue({ url: v.telegramUrl });
              zaloUrl.setValue({ url: v.zaloUrl });
            }}
          />
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void saveContact()}
                disabled={supportEmail.saving || discordUrl.saving || telegramUrl.saving || zaloUrl.saving}
                className="neo-button min-h-10 px-4 py-2 text-sm disabled:opacity-50"
              >
                <Save size={16} />
                {supportEmail.saving || discordUrl.saving || telegramUrl.saving || zaloUrl.saving ? "Đang lưu…" : "Lưu kênh liên hệ"}
              </button>
              {contactNote && <span className="text-sm font-bold text-[var(--success)]">{contactNote}</span>}
            </div>
            {[supportEmail, discordUrl, telegramUrl, zaloUrl].map((h, i) =>
              h.error ? (
                <p key={i} role="alert" className="neo-callout neo-callout-warning text-sm font-bold">
                  {h.error}
                </p>
              ) : null,
            )}
          </div>
        </section>
      )}

      {tab === "purchases" && (
        <section className="neo-card space-y-5 p-5 sm:p-6">
          <h2 className="text-xl font-black">Trang đã mua</h2>
          <p className="text-sm font-semibold text-[var(--muted)]">Đang sửa key: cms_purchases_mode.</p>
          <PurchasesModeEditor value={purchases.value} onChange={purchases.setValue} />
          <SaveBar hook={purchases} saveLabel="Lưu chế độ trang đã mua" />
        </section>
      )}

      {tab === "wallet" && (
        <section className="neo-card space-y-5 p-5 sm:p-6">
          <h2 className="text-xl font-black">Ví & rút tiền</h2>
          <p className="text-sm font-semibold text-[var(--muted)]">Đang sửa key: cms_wallet — số tiền rút tối thiểu và phần trăm phí rút áp cho form rút tiền ở trang Ví (/account).</p>
          <WalletEditor value={wallet.value} onChange={wallet.setValue} />
          <SaveBar hook={wallet} saveLabel="Lưu cài đặt ví" />
        </section>
      )}

      {tab === "game-accounts" && (
        <section className="neo-card space-y-5 p-5 sm:p-6">
          <h2 className="text-xl font-black">Tài khoản game</h2>
          <p className="text-sm font-semibold text-[var(--muted)]">Đang sửa key: cms_game_accounts — các mục con trên hub /game-accounts và bộ chọn loại game ở /store/acc-game.</p>
          <GameAccountsEditor value={gameAccounts.value} onChange={gameAccounts.setValue} />
          <SaveBar hook={gameAccounts} saveLabel="Lưu tài khoản game" />
        </section>
      )}

      {tab === "catalog" && (
        <section className="neo-card space-y-5 p-5 sm:p-6">
          <h2 className="text-xl font-black">Khoá học / Thư viện tool / Tài liệu</h2>
          <SubTabs items={CATALOG_SUBS} active={catalogSub} onPick={setCatalogSub} />
          {catalogSub === "courses" && (
            <div className="space-y-5">
              <p className="text-sm font-semibold text-[var(--muted)]">Đang sửa key: cms_courses.</p>
              <CourseEditor value={courses.value.courses} onChange={(v) => courses.setValue({ courses: v })} />
              <SaveBar hook={courses} saveLabel="Lưu khoá học" />
            </div>
          )}
          {catalogSub === "tools" && (
            <div className="space-y-5">
              <p className="text-sm font-semibold text-[var(--muted)]">Đang sửa key: cms_tools.</p>
              <ToolEditor value={tools.value.tools} onChange={(v) => tools.setValue({ tools: v })} />
              <SaveBar hook={tools} saveLabel="Lưu thư viện tool" />
            </div>
          )}
          {catalogSub === "docs" && (
            <div className="space-y-5">
              <p className="text-sm font-semibold text-[var(--muted)]">Đang sửa key: cms_docs.</p>
              <DocsEditor value={docs.value.sections} onChange={(v) => docs.setValue({ sections: v })} />
              <SaveBar hook={docs} saveLabel="Lưu tài liệu" />
            </div>
          )}
        </section>
      )}
    </div>
  );
}
