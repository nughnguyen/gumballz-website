// Tầng dữ liệu CMS cho Admin CMS (GumballZ Hub).
// Mọi nội dung chỉnh được trong admin (hero, thuê API, hành động trang chủ,
// sidebar, chế độ trang Đã mua, khoá học, tool, tài liệu, liên hệ) đều lưu
// trong bảng site_settings (key/value) và đọc qua /api/cms.
// Các giá trị mặc định cho courses/tools/apis lấy từ dữ liệu đã có trong
// app/lib/catalog/* — KHÔNG nhân đôi dữ liệu. Defaults cho slides/sidebar/
// actions/docs nằm ở file component (nơi render), không nằm ở đây.
//
// Ghi chú: file này thay thế bản placeholder Agent 4 tạo tạm (29/11) — bản đó
// chỉ có 4 key và fetchCmsSettings còn fallback đọc trực tiếp site_settings
// bằng anon key. Bản chính này theo đúng contract đợt ADMIN CMS: 14 key,
// fetchCmsSettings chỉ qua /api/cms, lỗi → {}.
import { getServerSupabase } from "@/app/utils/supabaseServer";
import { API_PLATFORMS } from "@/app/lib/catalog/apis";
import type { ApiPlatform } from "@/app/lib/catalog/apis";
import { COURSES } from "@/app/lib/catalog/course";
import type { CatalogCourse } from "@/app/lib/catalog/course";
import { TOOLS } from "@/app/lib/catalog/tools";
import type { CatalogTool } from "@/app/lib/catalog/tools";

// ---------------------------------------------------------------------------
// Types (contract cố định — các agent khác cũng dùng, đừng đổi tên)
// ---------------------------------------------------------------------------

export type CmsHeroSlide = {
  theme: "hs-blue" | "hs-violet" | "hs-sky" | "hs-amber" | "hs-rose" | "hs-emerald";
  kicker: string;
  title: string;
  desc: string;
  price?: string;
  ctaPrimary: { label: string; href: string };
  ctaSecondary: { label: string; href: string };
  points?: string[];
  buttonFx?: "" | "fx-press" | "fx-ripple" | "fx-shine" | "fx-shine-auto" | "fx-lift" | "fx-glow" | "fx-btn";
  art: "coin" | "steps" | "gauge" | "none";
  thumbUrl?: string;
  icon?: string;
};

// ApiPlatform nhưng slug mở (admin có thể thêm nền tảng mới) + cờ ẩn.
export type CmsApiPlatform = Omit<ApiPlatform, "slug"> & { slug: string; hidden?: boolean; logoUrl?: string };

export type CmsCourse = CatalogCourse & { hidden?: boolean };

export type CmsTool = CatalogTool & { hidden?: boolean };

export type CmsHomeAction = { label: string; labelEn?: string; href: string; icon: string; hidden?: boolean };

export type CmsSidebarGroup = { label: string; labelEn?: string; items: CmsSidebarItem[] };

export type CmsSidebarItem = {
  label: string;
  labelEn?: string;
  href: string;
  icon?: string;
  hidden?: boolean;
  children?: { label: string; labelEn?: string; href: string }[];
};

export type CmsDocSection = {
  id: string;
  title: string;
  titleEn?: string;
  description: string;
  descriptionEn?: string;
  href: string;
  icon?: string;
  visible: boolean;
};

// Hub Tài khoản game (/game-accounts) — mục con trỏ tới trang list thật.
// gameTypes: nhãn/ẩn/hiện/thứ tự cho bộ chọn loại game ở /store/acc-game;
// id loại game chỉ lấy từ dữ liệu thật (external_game_account_categories.game:
// "free_fire" | "lien_quan") — CMS không bịa id mới.
export type CmsGameAccountSection = {
  id: string;
  title: string;
  titleEn?: string;
  description: string;
  descriptionEn?: string;
  href: string;
  icon?: string;
  visible: boolean;
};

export type CmsGameType = {
  id: string;
  label: string;
  labelEn?: string;
  visible: boolean;
  /** URL logo game (dán bởi admin) — hiện trong pill chọn loại game. */
  logoUrl?: string;
  /** URL ảnh bìa game (dán bởi admin) — fallback khi danh mục chưa có ảnh bìa riêng. */
  coverUrl?: string;
};

export type CmsGameAccounts = {
  sections: CmsGameAccountSection[];
  gameTypes: CmsGameType[];
};

// ---------------------------------------------------------------------------
// Hằng số
// ---------------------------------------------------------------------------

export const CMS_KEYS = [
  "cms_hero",
  "cms_hero_api",
  "cms_hero_forum",
  "cms_rent_apis",
  "cms_home_actions",
  "cms_sidebar",
  "cms_purchases_mode",
  "cms_courses",
  "cms_tools",
  "cms_docs",
  "cms_game_accounts",
  "cms_wallet",
  "support_email",
  "discord_url",
  "telegram_url",
  "zalo_url",
] as const;

export type CmsKey = (typeof CMS_KEYS)[number];

function isCmsKey(key: string): key is CmsKey {
  return (CMS_KEYS as readonly string[]).includes(key);
}

// 12 file icon hero trong public/icons/hero/ (dùng cho slide hero).
export const HERO_ICONS = [
  "bell.svg",
  "chart-increasing.svg",
  "clipboard.svg",
  "coin.svg",
  "headphone.svg",
  "key.svg",
  "label.svg",
  "laptop.svg",
  "mantelpiece-clock.svg",
  "money-bag.svg",
  "spiral-calendar.svg",
  "wrapped-gift.svg",
] as const;

export const BUTTON_FX_OPTIONS = [
  "",
  "fx-press",
  "fx-ripple",
  "fx-shine",
  "fx-shine-auto",
  "fx-lift",
  "fx-glow",
  "fx-btn",
] as const;

// 3 mục mặc định của hub Tài khoản game — chép y nguyên tiêu đề/mô tả/link
// của 3 card đặc biệt từng nằm ở /store (StoreCatalog). Vòng quay may mắn
// KHÔNG vào hub (đã có mục riêng trên sidebar → /lucky-wheel). gameTypes mặc
// định rỗng: loại game suy ra từ dữ liệu thật lúc chạy, CMS chỉ ghi đè nhãn/
// ẩn/hiện/thứ tự khi admin lưu.
export const DEFAULT_GAME_ACCOUNT_SECTIONS: CmsGameAccountSection[] = [
  {
    id: "acc-game",
    title: "Acc game riêng",
    description: "Xem ảnh và chi tiết từng acc trước khi mua.",
    href: "/store/acc-game",
    icon: "Gamepad2",
    visible: true,
  },
  {
    id: "tui-mu",
    title: "Túi mù tài khoản",
    description: "Chọn mã túi, nhận acc ngẫu nhiên sau khi thanh toán.",
    href: "/store/tui-mu",
    icon: "ShoppingBag",
    visible: true,
  },
  {
    id: "cong-dong",
    title: "Acc cộng đồng",
    description: "Chọn số lượng và mua từ kho acc.",
    href: "/store/cong-dong",
    icon: "Users",
    visible: true,
  },
];

// Chỉ các key đã có nguồn serializable. Slides/sidebar/actions/docs lấy
// default ở file component, không nhân đôi vào đây.
export const CMS_DEFAULTS = {
  cms_courses: { courses: COURSES },
  cms_tools: { tools: TOOLS },
  cms_rent_apis: { platforms: API_PLATFORMS },
  cms_purchases_mode: { mode: "list" },
  cms_docs: {
    sections: [
      { id: "mc", title: "Tài liệu mod Minecraft", description: "Hướng dẫn cài đặt plugin GumballZPay cho máy chủ PaperMC, thiết lập kết nối thanh toán, dùng lệnh và xử lý các vấn đề thường gặp.", href: "/docs/mc", icon: "Boxes", visible: true },
      { id: "roblox", title: "Tài liệu thư viện Roblox", description: "GumballZ Library v1.0.0 — thư viện UI cho Roblox Scripters: tạo Window với Key System, Tab & Section, và các UI Element (Toggle, Slider, Dropdown, Keybind…).", href: "/docs/roblox", icon: "Gamepad2", visible: true },
    ],
  },
  cms_game_accounts: { sections: DEFAULT_GAME_ACCOUNT_SECTIONS, gameTypes: [] } as CmsGameAccounts,
  // Cài đặt ví & rút tiền: số tiền rút tối thiểu (VNĐ) + phần trăm phí rút.
  cms_wallet: { minWithdraw: 50000, withdrawFeePercent: 10 },
  support_email: { email: "contact.gumballz@gmail.com" },
  discord_url: { url: "" },
  telegram_url: { url: "" },
  zalo_url: { url: "" },
};

// ---------------------------------------------------------------------------
// Helpers đọc dữ liệu
// ---------------------------------------------------------------------------

/** Đọc nhiều key CMS phía server. Lỗi (thiếu env, thiếu bảng, lỗi DB) → {}. */
export async function getCmsSettings(keys: string[]): Promise<Record<string, unknown>> {
  try {
    const wanted = [...new Set(keys)].filter(isCmsKey);
    if (wanted.length === 0) return {};
    const supabase = getServerSupabase();
    const { data, error } = await supabase.from("site_settings").select("key,value").in("key", wanted);
    if (error || !data) return {};
    const settings: Record<string, unknown> = {};
    for (const row of data) settings[row.key] = row.value;
    return settings;
  } catch {
    return {};
  }
}

/** Đọc nhiều key CMS phía client qua /api/cms. Lỗi → {}. */
export async function fetchCmsSettings(keys: string[]): Promise<Record<string, unknown>> {
  try {
    const res = await fetch(`/api/cms?keys=${encodeURIComponent(keys.join(","))}`);
    if (!res.ok) return {};
    const body: unknown = await res.json().catch(() => null);
    const settings = (body as { settings?: unknown } | null)?.settings;
    return settings && typeof settings === "object" && !Array.isArray(settings)
      ? (settings as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

// ---------------------------------------------------------------------------
// Validation (trả null = hợp lệ, chuỗi = thông báo lỗi)
// Quy tắc chung: key lạ → lỗi; mảng ≤ 100 mục; string ≤ 500 ký tự
// (desc/description/excerpt ≤ 2000; tool descriptionHtml ≤ 200000);
// tổng JSON ≤ 500KB; enum phải thuộc tập cho phép;
// thumbUrl/coverUrl/downloadUrl phải bắt đầu http://, https:// hoặc "/";
// icon ≤ 40 ký tự; key liên hệ tái dùng đúng validation của settings route.
// ---------------------------------------------------------------------------

const MAX_JSON_BYTES = 500 * 1024;
const MAX_STR = 500;
const MAX_DESC = 2000;
const MAX_HTML = 200000;
const MAX_ITEMS = 100;

const HERO_THEMES: readonly string[] = ["hs-blue", "hs-violet", "hs-sky", "hs-amber", "hs-rose", "hs-emerald"];
const HERO_ARTS: readonly string[] = ["coin", "steps", "gauge", "none"];
const PURCHASE_MODES: readonly string[] = ["list", "lookup", "transaction"];
const BUTTON_FX: readonly string[] = [...BUTTON_FX_OPTIONS];

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

/** String bắt buộc, ≤ max ký tự. */
function reqStr(obj: Record<string, unknown>, field: string, max: number, label: string): string | null {
  const v = obj[field];
  if (typeof v !== "string") return `${label} không hợp lệ.`;
  if (v.length > max) return `${label} quá dài (tối đa ${max} ký tự).`;
  return null;
}

/** String tùy chọn (vắng thì thôi), nếu có phải là string ≤ max ký tự. */
function optStr(obj: Record<string, unknown>, field: string, max: number, label: string): string | null {
  const v = obj[field];
  if (v === undefined) return null;
  if (typeof v !== "string") return `${label} không hợp lệ.`;
  if (v.length > max) return `${label} quá dài (tối đa ${max} ký tự).`;
  return null;
}

/** URL/đường dẫn bắt buộc: string, bắt đầu http://, https:// hoặc "/". */
function reqUrl(obj: Record<string, unknown>, field: string, label: string): string | null {
  const v = obj[field];
  if (typeof v !== "string" || v.length === 0) return `${label} không hợp lệ.`;
  if (v.length > MAX_STR) return `${label} quá dài (tối đa ${MAX_STR} ký tự).`;
  if (!/^(https?:\/\/|\/)/i.test(v)) return `${label} phải bắt đầu bằng http://, https:// hoặc "/".`;
  return null;
}

/** URL/đường dẫn tùy chọn. */
function optUrl(obj: Record<string, unknown>, field: string, label: string): string | null {
  const v = obj[field];
  if (v === undefined) return null;
  return reqUrl(obj, field, label);
}

/** Icon: string ≤ 40 ký tự (tên file hoặc tên icon). */
function optIcon(obj: Record<string, unknown>, field: string, label: string): string | null {
  return optStr(obj, field, 40, label);
}

/** Boolean bắt buộc / tùy chọn. */
function reqBool(obj: Record<string, unknown>, field: string, label: string): string | null {
  return typeof obj[field] === "boolean" ? null : `${label} không hợp lệ.`;
}

function optBool(obj: Record<string, unknown>, field: string, label: string): string | null {
  const v = obj[field];
  return v === undefined || typeof v === "boolean" ? null : `${label} không hợp lệ.`;
}

/** Số bắt buộc / tùy chọn (kể cả null cho field nullable). */
function reqNum(obj: Record<string, unknown>, field: string, label: string): string | null {
  return isFiniteNumber(obj[field]) ? null : `${label} không hợp lệ.`;
}

function optNumOrNull(obj: Record<string, unknown>, field: string, label: string): string | null {
  const v = obj[field];
  return v === undefined || v === null || isFiniteNumber(v) ? null : `${label} không hợp lệ.`;
}

/** Mảng string, mỗi mục ≤ itemMax, tổng ≤ 100 mục. */
function reqStrArray(obj: Record<string, unknown>, field: string, label: string, itemMax = MAX_STR): string | null {
  const v = obj[field];
  if (!Array.isArray(v)) return `${label} không hợp lệ.`;
  if (v.length > MAX_ITEMS) return `${label} quá nhiều mục (tối đa ${MAX_ITEMS}).`;
  for (const item of v) {
    if (typeof item !== "string" || item.length > itemMax) return `${label} có mục không hợp lệ.`;
  }
  return null;
}

function optStrArray(obj: Record<string, unknown>, field: string, label: string, itemMax = MAX_STR): string | null {
  if (obj[field] === undefined) return null;
  return reqStrArray(obj, field, label, itemMax);
}

/** Mảng object (record), tổng ≤ 100 mục. */
function reqObjArray(obj: Record<string, unknown>, field: string, label: string): Record<string, unknown>[] | string {
  const v = obj[field];
  if (!Array.isArray(v)) return `${label} không hợp lệ.`;
  if (v.length > MAX_ITEMS) return `${label} quá nhiều mục (tối đa ${MAX_ITEMS}).`;
  for (const item of v) {
    if (!isRecord(item)) return `${label} có mục không hợp lệ.`;
  }
  return v as Record<string, unknown>[];
}

function optObjArray(obj: Record<string, unknown>, field: string, label: string): Record<string, unknown>[] | string | null {
  if (obj[field] === undefined) return null;
  return reqObjArray(obj, field, label);
}

/** Chạy tuần tự các bước kiểm tra, trả lỗi đầu tiên (nếu có). */
function firstError(checks: (string | null)[]): string | null {
  for (const e of checks) if (e) return e;
  return null;
}

function validateCta(obj: Record<string, unknown>, field: string, label: string): string | null {
  const cta = obj[field];
  if (!isRecord(cta)) return `${label} không hợp lệ.`;
  return firstError([reqStr(cta, "label", MAX_STR, `Nhãn ${label.toLowerCase()}`), reqStr(cta, "href", MAX_STR, `Đường dẫn ${label.toLowerCase()}`)]);
}

function validateHeroSlides(value: Record<string, unknown>): string | null {
  const slides = reqObjArray(value, "slides", "Danh sách slide");
  if (typeof slides === "string") return slides;
  for (let i = 0; i < slides.length; i++) {
    const s = slides[i];
    const n = `Slide ${i + 1}`;
    const err = firstError([
      typeof s.theme === "string" && HERO_THEMES.includes(s.theme) ? null : `Theme của ${n.toLowerCase()} không hợp lệ.`,
      reqStr(s, "kicker", MAX_STR, `Kicker của ${n.toLowerCase()}`),
      reqStr(s, "title", MAX_STR, `Tiêu đề của ${n.toLowerCase()}`),
      reqStr(s, "desc", MAX_DESC, `Mô tả của ${n.toLowerCase()}`),
      optStr(s, "price", MAX_STR, `Giá của ${n.toLowerCase()}`),
      validateCta(s, "ctaPrimary", `Nút chính của ${n.toLowerCase()}`),
      validateCta(s, "ctaSecondary", `Nút phụ của ${n.toLowerCase()}`),
      optStrArray(s, "points", `Điểm nổi bật của ${n.toLowerCase()}`),
      s.buttonFx === undefined || (typeof s.buttonFx === "string" && BUTTON_FX.includes(s.buttonFx))
        ? null
        : `Hiệu ứng nút của ${n.toLowerCase()} không hợp lệ.`,
      typeof s.art === "string" && HERO_ARTS.includes(s.art) ? null : `Ảnh minh hoạ của ${n.toLowerCase()} không hợp lệ.`,
      optUrl(s, "thumbUrl", `Ảnh thu nhỏ của ${n.toLowerCase()}`),
      optIcon(s, "icon", `Icon của ${n.toLowerCase()}`),
    ]);
    if (err) return err;
  }
  return null;
}

function validateApiPlatforms(value: Record<string, unknown>): string | null {
  const platforms = reqObjArray(value, "platforms", "Danh sách nền tảng API");
  if (typeof platforms === "string") return platforms;
  for (let i = 0; i < platforms.length; i++) {
    const p = platforms[i];
    const n = `Nền tảng API ${i + 1}`;
    const err = firstError([
      reqStr(p, "slug", MAX_STR, `Slug của ${n.toLowerCase()}`),
      reqStr(p, "name", MAX_STR, `Tên của ${n.toLowerCase()}`),
      reqStr(p, "group", MAX_STR, `Nhóm của ${n.toLowerCase()}`),
      reqStr(p, "baseUrl", MAX_STR, `Base URL của ${n.toLowerCase()}`),
      reqStr(p, "description", MAX_DESC, `Mô tả của ${n.toLowerCase()}`),
      reqStrArray(p, "highlights", `Điểm nổi bật của ${n.toLowerCase()}`),
      reqStr(p, "cardEndpointLabel", MAX_STR, `Nhãn endpoint của ${n.toLowerCase()}`),
      reqNum(p, "fromPrice", `Giá khởi điểm của ${n.toLowerCase()}`),
      reqNum(p, "introEndpointCount", `Số endpoint của ${n.toLowerCase()}`),
      reqNum(p, "introGroupCount", `Số nhóm endpoint của ${n.toLowerCase()}`),
      reqStr(p, "introPlatformName", MAX_STR, `Tên nền tảng giới thiệu của ${n.toLowerCase()}`),
      reqNum(p, "freeQuota", `Hạn mức miễn phí của ${n.toLowerCase()}`),
      reqNum(p, "freeRate", `Tốc độ miễn phí của ${n.toLowerCase()}`),
      optUrl(p, "logoUrl", `Logo của ${n.toLowerCase()}`),
      optBool(p, "hidden", `Cờ ẩn của ${n.toLowerCase()}`),
    ]);
    if (err) return err;
    // cycleDiscounts: { 3, 6, 12 } đều là số.
    const cd = p.cycleDiscounts;
    if (!isRecord(cd)) return `Giảm giá theo chu kỳ của ${n.toLowerCase()} không hợp lệ.`;
    for (const k of ["3", "6", "12"]) {
      if (!isFiniteNumber(cd[k])) return `Giảm giá theo chu kỳ của ${n.toLowerCase()} không hợp lệ.`;
    }
    // plans: ≤ 100 gói.
    const plans = reqObjArray(p, "plans", `Gói của ${n.toLowerCase()}`);
    if (typeof plans === "string") return plans;
    for (let j = 0; j < plans.length; j++) {
      const plan = plans[j];
      const planErr = firstError([
        reqStr(plan, "id", MAX_STR, `ID gói ${j + 1}`),
        reqStr(plan, "name", MAX_STR, `Tên gói ${j + 1}`),
        reqStr(plan, "description", MAX_DESC, `Mô tả gói ${j + 1}`),
        reqNum(plan, "priceMonthly", `Giá tháng của gói ${j + 1}`),
        reqNum(plan, "requestsPerMonth", `Số request/tháng của gói ${j + 1}`),
        reqNum(plan, "rateLimitPerMin", `Giới hạn/phút của gói ${j + 1}`),
        reqStrArray(plan, "features", `Tính năng của gói ${j + 1}`),
        optStr(plan, "badge", MAX_STR, `Nhãn của gói ${j + 1}`),
      ]);
      if (planErr) return planErr;
    }
  }
  return null;
}

function validateCourses(value: Record<string, unknown>): string | null {
  const courses = reqObjArray(value, "courses", "Danh sách khoá học");
  if (typeof courses === "string") return courses;
  for (let i = 0; i < courses.length; i++) {
    const c = courses[i];
    const n = `Khoá học ${i + 1}`;
    const err = firstError([
      reqStr(c, "id", MAX_STR, `ID của ${n.toLowerCase()}`),
      reqStr(c, "title", MAX_STR, `Tiêu đề của ${n.toLowerCase()}`),
      reqNum(c, "sessionsCount", `Số buổi của ${n.toLowerCase()}`),
      reqStr(c, "estimatedDuration", MAX_STR, `Thời lượng của ${n.toLowerCase()}`),
      reqStr(c, "requiredLevel", MAX_STR, `Trình độ của ${n.toLowerCase()}`),
      reqNum(c, "price", `Giá của ${n.toLowerCase()}`),
      reqStrArray(c, "tags", `Thẻ của ${n.toLowerCase()}`),
      reqUrl(c, "coverUrl", `Ảnh bìa của ${n.toLowerCase()}`),
      optBool(c, "hidden", `Cờ ẩn của ${n.toLowerCase()}`),
    ]);
    if (err) return err;
    const chapters = reqObjArray(c, "chapters", `Chương của ${n.toLowerCase()}`);
    if (typeof chapters === "string") return chapters;
    for (let j = 0; j < chapters.length; j++) {
      const ch = chapters[j];
      const chErr = reqStr(ch, "title", MAX_STR, `Tiêu đề chương ${j + 1}`);
      if (chErr) return chErr;
      const lessons = reqObjArray(ch, "lessons", `Bài học chương ${j + 1}`);
      if (typeof lessons === "string") return lessons;
      for (let k = 0; k < lessons.length; k++) {
        const lesson = lessons[k];
        const lessonErr = firstError([
          reqStr(lesson, "title", MAX_STR, `Tiêu đề bài ${k + 1}`),
          lesson.videoUrl === undefined || lesson.videoUrl === null
            ? null
            : typeof lesson.videoUrl === "string" && lesson.videoUrl.length <= MAX_STR
              ? null
              : `Video của bài ${k + 1} không hợp lệ.`,
          reqBool(lesson, "hasQuiz", `Cờ quiz của bài ${k + 1}`),
        ]);
        if (lessonErr) return lessonErr;
      }
    }
  }
  return null;
}

function validateTools(value: Record<string, unknown>): string | null {
  const tools = reqObjArray(value, "tools", "Danh sách tool");
  if (typeof tools === "string") return tools;
  for (let i = 0; i < tools.length; i++) {
    const t = tools[i];
    const n = `Tool ${i + 1}`;
    const err = firstError([
      reqStr(t, "id", MAX_STR, `ID của ${n.toLowerCase()}`),
      reqStr(t, "name", MAX_STR, `Tên của ${n.toLowerCase()}`),
      reqStr(t, "nameEn", MAX_STR, `Tên tiếng Anh của ${n.toLowerCase()}`),
      t.category === undefined || t.category === null
        ? null
        : typeof t.category === "string" && t.category.length <= MAX_STR
          ? null
          : `Danh mục của ${n.toLowerCase()} không hợp lệ.`,
      reqStr(t, "descriptionHtml", MAX_HTML, `Mô tả HTML của ${n.toLowerCase()}`),
      reqStr(t, "excerpt", MAX_DESC, `Mô tả ngắn của ${n.toLowerCase()}`),
      reqUrl(t, "downloadUrl", `Link tải của ${n.toLowerCase()}`),
      t.fileType === undefined || t.fileType === null
        ? null
        : typeof t.fileType === "string" && t.fileType.length <= MAX_STR
          ? null
          : `Loại file của ${n.toLowerCase()} không hợp lệ.`,
      optNumOrNull(t, "fileSize", `Kích thước file của ${n.toLowerCase()}`),
      t.safety === undefined || t.safety === null
        ? null
        : typeof t.safety === "string" && t.safety.length <= MAX_STR
          ? null
          : `Trạng thái quét của ${n.toLowerCase()} không hợp lệ.`,
      optIcon(t, "icon", `Icon của ${n.toLowerCase()}`),
      reqNum(t, "createdAt", `Ngày tạo của ${n.toLowerCase()}`),
      optBool(t, "hidden", `Cờ ẩn của ${n.toLowerCase()}`),
    ]);
    if (err) return err;
  }
  return null;
}

function validateHomeActions(value: Record<string, unknown>): string | null {
  const err = firstError([
    reqStr(value, "title", MAX_STR, "Tiêu đề mục hành động"),
    optStr(value, "titleEn", MAX_STR, "Tiêu đề tiếng Anh mục hành động"),
  ]);
  if (err) return err;
  const actions = reqObjArray(value, "actions", "Danh sách hành động");
  if (typeof actions === "string") return actions;
  for (let i = 0; i < actions.length; i++) {
    const a = actions[i];
    const actionErr = firstError([
      reqStr(a, "label", MAX_STR, `Nhãn hành động ${i + 1}`),
      optStr(a, "labelEn", MAX_STR, `Nhãn tiếng Anh hành động ${i + 1}`),
      reqStr(a, "href", MAX_STR, `Đường dẫn hành động ${i + 1}`),
      reqStr(a, "icon", 40, `Icon hành động ${i + 1}`),
      optBool(a, "hidden", `Cờ ẩn hành động ${i + 1}`),
    ]);
    if (actionErr) return actionErr;
  }
  return null;
}

function validateSidebar(value: Record<string, unknown>): string | null {
  const groups = reqObjArray(value, "groups", "Danh sách nhóm sidebar");
  if (typeof groups === "string") return groups;
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    const gErr = firstError([
      reqStr(g, "label", MAX_STR, `Nhãn nhóm sidebar ${i + 1}`),
      optStr(g, "labelEn", MAX_STR, `Nhãn tiếng Anh nhóm sidebar ${i + 1}`),
    ]);
    if (gErr) return gErr;
    const items = reqObjArray(g, "items", `Mục của nhóm sidebar ${i + 1}`);
    if (typeof items === "string") return items;
    for (let j = 0; j < items.length; j++) {
      const item = items[j];
      const itemErr = firstError([
        reqStr(item, "label", MAX_STR, `Nhãn mục sidebar ${j + 1}`),
        optStr(item, "labelEn", MAX_STR, `Nhãn tiếng Anh mục sidebar ${j + 1}`),
        reqStr(item, "href", MAX_STR, `Đường dẫn mục sidebar ${j + 1}`),
        optIcon(item, "icon", `Icon mục sidebar ${j + 1}`),
        optBool(item, "hidden", `Cờ ẩn mục sidebar ${j + 1}`),
      ]);
      if (itemErr) return itemErr;
      const children = optObjArray(item, "children", `Mục con sidebar ${j + 1}`);
      if (typeof children === "string") return children;
      if (children) {
        for (let k = 0; k < children.length; k++) {
          const child = children[k];
          const childErr = firstError([
            reqStr(child, "label", MAX_STR, `Nhãn mục con ${k + 1}`),
            optStr(child, "labelEn", MAX_STR, `Nhãn tiếng Anh mục con ${k + 1}`),
            reqStr(child, "href", MAX_STR, `Đường dẫn mục con ${k + 1}`),
          ]);
          if (childErr) return childErr;
        }
      }
    }
  }
  return null;
}

function validateDocs(value: Record<string, unknown>): string | null {
  const sections = reqObjArray(value, "sections", "Danh sách mục tài liệu");
  if (typeof sections === "string") return sections;
  for (let i = 0; i < sections.length; i++) {
    const s = sections[i];
    const err = firstError([
      reqStr(s, "id", MAX_STR, `ID mục tài liệu ${i + 1}`),
      reqStr(s, "title", MAX_STR, `Tiêu đề mục tài liệu ${i + 1}`),
      optStr(s, "titleEn", MAX_STR, `Tiêu đề tiếng Anh mục tài liệu ${i + 1}`),
      reqStr(s, "description", MAX_DESC, `Mô tả mục tài liệu ${i + 1}`),
      optStr(s, "descriptionEn", MAX_DESC, `Mô tả tiếng Anh mục tài liệu ${i + 1}`),
      reqStr(s, "href", MAX_STR, `Đường dẫn mục tài liệu ${i + 1}`),
      optIcon(s, "icon", `Icon mục tài liệu ${i + 1}`),
      reqBool(s, "visible", `Cờ hiển thị mục tài liệu ${i + 1}`),
    ]);
    if (err) return err;
  }
  return null;
}

function validateGameAccounts(value: Record<string, unknown>): string | null {
  const sections = reqObjArray(value, "sections", "Danh sách mục tài khoản game");
  if (typeof sections === "string") return sections;
  for (let i = 0; i < sections.length; i++) {
    const s = sections[i];
    const err = firstError([
      reqStr(s, "id", MAX_STR, `ID mục tài khoản game ${i + 1}`),
      reqStr(s, "title", MAX_STR, `Tiêu đề mục tài khoản game ${i + 1}`),
      optStr(s, "titleEn", MAX_STR, `Tiêu đề tiếng Anh mục tài khoản game ${i + 1}`),
      reqStr(s, "description", MAX_DESC, `Mô tả mục tài khoản game ${i + 1}`),
      optStr(s, "descriptionEn", MAX_DESC, `Mô tả tiếng Anh mục tài khoản game ${i + 1}`),
      reqUrl(s, "href", `Đường dẫn mục tài khoản game ${i + 1}`),
      optIcon(s, "icon", `Icon mục tài khoản game ${i + 1}`),
      reqBool(s, "visible", `Cờ hiển thị mục tài khoản game ${i + 1}`),
    ]);
    if (err) return err;
  }
  const gameTypes = reqObjArray(value, "gameTypes", "Danh sách loại game");
  if (typeof gameTypes === "string") return gameTypes;
  for (let i = 0; i < gameTypes.length; i++) {
    const g = gameTypes[i];
    const err = firstError([
      reqStr(g, "id", MAX_STR, `ID loại game ${i + 1}`),
      reqStr(g, "label", MAX_STR, `Nhãn loại game ${i + 1}`),
      optStr(g, "labelEn", MAX_STR, `Nhãn tiếng Anh loại game ${i + 1}`),
      optUrl(g, "logoUrl", `Logo loại game ${i + 1}`),
      optUrl(g, "coverUrl", `Ảnh bìa loại game ${i + 1}`),
      reqBool(g, "visible", `Cờ hiển thị loại game ${i + 1}`),
    ]);
    if (err) return err;
  }
  return null;
}

/** Validation cài đặt ví: rút tối thiểu 0–100.000.000đ, phí rút 0–100%. */
function validateWallet(value: Record<string, unknown>): string | null {
  const min = value.minWithdraw;
  if (min !== undefined && (typeof min !== "number" || !Number.isSafeInteger(min) || min < 0 || min > 100000000)) {
    return "Số tiền rút tối thiểu không hợp lệ (0 – 100.000.000).";
  }
  const pct = value.withdrawFeePercent;
  if (pct !== undefined && (typeof pct !== "number" || !Number.isFinite(pct) || pct < 0 || pct > 100)) {
    return "Phần trăm phí rút không hợp lệ (0 – 100).";
  }
  return null;
}

/** Validation key liên hệ — y hệt settings route (email regex, URL http(s), ≤ 500). */
function validateContact(value: Record<string, unknown>, field: "email" | "url"): string | null {
  const raw = value[field];
  if (raw !== undefined && typeof raw !== "string") return "Yêu cầu không hợp lệ.";
  const text = typeof raw === "string" ? raw.trim() : "";
  if (text.length > MAX_STR) return "Giá trị quá dài (tối đa 500 ký tự).";
  if (field === "email" && text && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
    return "Email hỗ trợ không hợp lệ.";
  }
  if (field === "url" && text && !/^https?:\/\//i.test(text)) {
    return "Link phải bắt đầu bằng http:// hoặc https://.";
  }
  return null;
}

export function validateCmsValue(key: string, value: unknown): string | null {
  if (!isCmsKey(key)) return "Khóa cài đặt không được hỗ trợ.";
  if (!isRecord(value)) return "Yêu cầu không hợp lệ.";
  let json: string;
  try {
    json = JSON.stringify(value) ?? "";
  } catch {
    return "Yêu cầu không hợp lệ.";
  }
  if (json.length > MAX_JSON_BYTES) return "Dữ liệu quá lớn (tối đa 500KB).";
  switch (key) {
    case "cms_hero":
    case "cms_hero_api":
    case "cms_hero_forum":
      return validateHeroSlides(value);
    case "cms_rent_apis":
      return validateApiPlatforms(value);
    case "cms_home_actions":
      return validateHomeActions(value);
    case "cms_sidebar":
      return validateSidebar(value);
    case "cms_purchases_mode":
      return typeof value.mode === "string" && PURCHASE_MODES.includes(value.mode)
        ? null
        : "Chế độ hiển thị trang Đã mua không hợp lệ.";
    case "cms_courses":
      return validateCourses(value);
    case "cms_tools":
      return validateTools(value);
    case "cms_docs":
      return validateDocs(value);
    case "cms_game_accounts":
      return validateGameAccounts(value);
    case "cms_wallet":
      return validateWallet(value);
    case "support_email":
      return validateContact(value, "email");
    case "discord_url":
    case "telegram_url":
    case "zalo_url":
      return validateContact(value, "url");
  }
}
