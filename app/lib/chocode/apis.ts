// Dữ liệu Thuê API — copy từ chocode.com.vn (trang /apis + API công khai
// /api/content/public-catalog?section=apiPlatforms). Chỉ đổi tên ChoCode → GumballZ.
// Giá/gói/endpoint là của Chocode — user thay dần bằng gói của GumballZ sau.
export type ApiPlan = {
  id: string;
  name: string;
  description: string;
  priceMonthly: number; // -1 = liên hệ báo giá
  requestsPerMonth: number; // 0 = không giới hạn
  rateLimitPerMin: number; // 0 = không giới hạn
  features: string[];
  badge?: string;
};

export type ApiPlatform = {
  slug: "muse" | "shopee-affiliate" | "shopee" | "tiktok-app";
  name: string;
  group: "AI Suite" | "E-commerce API" | "Social API";
  baseUrl: string;
  description: string;
  highlights: string[];
  cardEndpointLabel: string;
  fromPrice: number;
  introEndpointCount: number;
  introGroupCount: number;
  introPlatformName: string;
  freeQuota: number;
  freeRate: number;
  cycleDiscounts: { 3: number; 6: number; 12: number };
  plans: ApiPlan[];
};

const enterprise: ApiPlan = {
  id: "enterprise",
  name: "Doanh nghiệp",
  description: "Hạn mức riêng, hợp đồng và xuất hoá đơn.",
  priceMonthly: -1,
  requestsPerMonth: 0,
  rateLimitPerMin: 0,
  features: ["Hạn mức theo nhu cầu", "Endpoint theo yêu cầu", "Xuất hoá đơn VAT"],
};

const businessFeatures = ["Mọi quyền lợi Pro", "Báo trước khi API thay đổi", "Nhóm hỗ trợ riêng"];

export const API_PLATFORMS: ApiPlatform[] = [
  {
    slug: "muse",
    name: "Muse from Meta API",
    group: "AI Suite",
    baseUrl: "https://muse-api.chocode.com.vn",
    description:
      "Cổng AI Agent, Cloud VM Sandbox, Spaces V2 & Voice TTS của Muse from Meta (v18.0.0.8.161)",
    highlights: [
      "169 endpoint Muse from Meta",
      "Token & Cookie quản lý theo API key",
      "AI Agent Chat, Spaces V2 & Scheduled Tasks",
      "Cloud VM, Confidential VM & SSH Sandbox",
      "Proton Voice TTS, Muse Mail & 330 API DEX",
    ],
    cardEndpointLabel: "169 endpoint Muse from Meta",
    fromPrice: 299000,
    introEndpointCount: 169,
    introGroupCount: 15,
    introPlatformName: "Muse from Meta",
    freeQuota: 1000,
    freeRate: 20,
    cycleDiscounts: { 3: 5, 6: 10, 12: 20 },
    plans: [
      { id: "free", name: "Free", description: "Có API key là dùng được.", priceMonthly: 0, requestsPerMonth: 1000, rateLimitPerMin: 20, features: ["Tự áp dụng cho mọi API key", "Gọi được mọi endpoint Muse AI", "Lượt làm mới đầu mỗi tháng"] },
      { id: "basic", name: "Basic", description: "Cho developer và dự án AI cá nhân.", priceMonthly: 299000, requestsPerMonth: 15000, rateLimitPerMin: 60, features: ["AI Chat, Sessions, Spaces V2 & Tasks", "Proton Voice TTS & Muse Mail @muse.ai", "Thống kê lượt gọi chi tiết"] },
      { id: "pro", name: "Pro", description: "Cho hệ thống Agent tự động hóa & Cloud VM.", priceMonthly: 499000, requestsPerMonth: 60000, rateLimitPerMin: 150, badge: "Phổ biến nhất", features: ["Toàn bộ 169 endpoint Muse from Meta", "Cloud VM, Confidential VM, SSH & Filesystem", "Connectors, Custom MCP & 330 API DEX"] },
      { id: "business", name: "Business", description: "Cho team và lưu lượng lớn.", priceMonthly: 1499000, requestsPerMonth: 200000, rateLimitPerMin: 300, features: businessFeatures },
      enterprise,
    ],
  },
  {
    slug: "shopee-affiliate",
    name: "Shopee Affiliate API",
    group: "E-commerce API",
    baseUrl: "https://shopee-affiliate.chocode.com.vn",
    description: "Cổng tiếp thị liên kết Shopee Affiliate & Open API GraphQL",
    highlights: [
      "112 endpoint Shopee Affiliate",
      "Cookie quản lý theo API key",
      "Tạo link rút gọn shp.ee & s.shopee.vn",
      "Hoa hồng Xtra & Ưu đãi độc quyền",
      "Báo cáo chuyển đổi, Click & Thanh toán",
    ],
    cardEndpointLabel: "112 endpoint Shopee Affiliate",
    fromPrice: 199000,
    introEndpointCount: 112,
    introGroupCount: 13,
    introPlatformName: "Shopee Affiliate",
    freeQuota: 1000,
    freeRate: 10,
    cycleDiscounts: { 3: 5, 6: 10, 12: 20 },
    plans: [
      { id: "free", name: "Free", description: "Có API key là dùng được.", priceMonthly: 0, requestsPerMonth: 1000, rateLimitPerMin: 10, features: ["Tự áp dụng cho mọi API key", "Gọi được mọi endpoint Affiliate", "Lượt làm mới đầu mỗi tháng"] },
      { id: "basic", name: "Basic", description: "Cho KOC/KOL và tool cá nhân.", priceMonthly: 199000, requestsPerMonth: 12000, rateLimitPerMin: 40, features: ["Tạo link rút gọn shp.ee & s.shopee.vn", "Tra cứu Hoa hồng Xtra & Sản phẩm", "Báo cáo chuyển đổi & lượt Click"] },
      { id: "pro", name: "Pro", description: "Cho hệ thống hoàn tiền & MCN/Publisher.", priceMonthly: 399000, requestsPerMonth: 50000, rateLimitPerMin: 120, badge: "Phổ biến nhất", features: ["Toàn bộ 112 endpoint Shopee Affiliate", "Chuyển đổi hàng loạt & Open API GraphQL", "Đối soát thanh toán, hóa đơn & thuế"] },
      { id: "business", name: "Business", description: "Cho team và lưu lượng lớn.", priceMonthly: 990000, requestsPerMonth: 200000, rateLimitPerMin: 300, features: businessFeatures },
      enterprise,
    ],
  },
  {
    slug: "shopee",
    name: "Shopee API",
    group: "E-commerce API",
    baseUrl: "https://shopee-api.chocode.com.vn",
    description:
      "338 API Shopee: Quản lý Cookie theo API Key, Tạo link Affiliate, Sản phẩm, Cửa hàng, Đơn hàng, Giỏ hàng, Đặt hàng, Chat & Upload Video",
    highlights: [
      "338 endpoint Shopee",
      "Cookie quản lý theo API key",
      "Tạo link Affiliate",
      "Giỏ hàng & đặt hàng",
      "Chat & upload video",
    ],
    cardEndpointLabel: "338 endpoint Shopee",
    fromPrice: 299000,
    introEndpointCount: 392,
    introGroupCount: 19,
    introPlatformName: "Shopee",
    freeQuota: 125,
    freeRate: 10,
    cycleDiscounts: { 3: 5, 6: 10, 12: 20 },
    plans: [
      { id: "free", name: "Free", description: "Có API key là dùng được.", priceMonthly: 0, requestsPerMonth: 125, rateLimitPerMin: 10, features: ["Tự áp dụng cho mọi API key", "Gọi được mọi endpoint", "Lượt làm mới đầu mỗi tháng"] },
      { id: "basic", name: "Basic", description: "Cho shop và tool cá nhân.", priceMonthly: 299000, requestsPerMonth: 12000, rateLimitPerMin: 40, features: ["Sản phẩm, cửa hàng, đơn hàng", "Tạo link Affiliate", "Thống kê lượt gọi"] },
      { id: "pro", name: "Pro", description: "Cho seller và dịch vụ đang chạy thật.", priceMonthly: 499000, requestsPerMonth: 50000, rateLimitPerMin: 120, badge: "Phổ biến nhất", features: ["Toàn bộ 338 endpoint", "Giỏ hàng, đặt hàng, chat & upload video", "Hỗ trợ ưu tiên"] },
      { id: "business", name: "Business", description: "Cho team và lưu lượng lớn.", priceMonthly: 1499000, requestsPerMonth: 150000, rateLimitPerMin: 300, features: businessFeatures },
      enterprise,
    ],
  },
  {
    slug: "tiktok-app",
    name: "TikTok App API",
    group: "Social API",
    baseUrl: "https://tiktok-app.chocode.com.vn",
    description:
      "132 API TikTok App: Quản lý Cookie & Đăng nhập Email theo API Key, Nhắn tin IM, Tim/Follow/Comment, Tải Video không logo, Đăng Video, TikTok Shop & Livestream",
    highlights: [
      "131 endpoint TikTok App",
      "Hồ sơ & Video Creator, Affiliate",
      "TikTok Shop, Giỏ hàng & Sản phẩm",
      "Cookie quản lý theo API key",
      "Tải video không logo & Đăng video",
    ],
    cardEndpointLabel: "131 endpoint TikTok App",
    fromPrice: 299000,
    introEndpointCount: 132,
    introGroupCount: 15,
    introPlatformName: "TikTok App",
    freeQuota: 125,
    freeRate: 10,
    cycleDiscounts: { 3: 5, 6: 10, 12: 20 },
    plans: [
      { id: "free", name: "Free", description: "Có API key là dùng được.", priceMonthly: 0, requestsPerMonth: 125, rateLimitPerMin: 10, features: ["Tự áp dụng cho mọi API key", "Gọi được mọi endpoint", "Lượt làm mới đầu mỗi tháng"] },
      { id: "basic", name: "Basic", description: "Cho shop, KOC và tool cá nhân.", priceMonthly: 299000, requestsPerMonth: 11000, rateLimitPerMin: 40, features: ["Hồ sơ & Video Creator, TikTok Shop", "Tải video không logo HD", "Thống kê lượt gọi"] },
      { id: "pro", name: "Pro", description: "Cho seller, MCN và dịch vụ đang chạy thật.", priceMonthly: 499000, requestsPerMonth: 50000, rateLimitPerMin: 120, badge: "Phổ biến nhất", features: ["Toàn bộ 131 endpoint TikTok App", "Cookie riêng, Nhắn tin, Tim/Follow & Đăng video", "Hỗ trợ ưu tiên"] },
      { id: "business", name: "Business", description: "Cho team và lưu lượng lớn.", priceMonthly: 1499000, requestsPerMonth: 200000, rateLimitPerMin: 300, features: businessFeatures },
      enterprise,
    ],
  },
];

export const API_FAQ: { q: string; a: string }[] = [
  { q: "Chưa mua gói có dùng được không?", a: "Được. Ai có API key đều tự ở gói Free của từng API, lượt làm mới đầu mỗi tháng. Cần nhiều hơn thì mua gói, hết hạn gói lại quay về Free." },
  { q: "Hạn mức tính thế nào?", a: "Mỗi lượt gọi thành công hoặc lỗi do yêu cầu (4xx) trừ một lượt. Lỗi phía máy chủ (5xx) không bị trừ. Mua nhiều tháng thì hạn mức cộng dồn cho cả kỳ." },
  { q: "Hết lượt hoặc hết hạn thì sao?", a: "Hết lượt API trả mã 429. Gói trả phí hết hạn thì tự về gói Free. Mua hoặc nâng cấp xong là có hạn mức mới sau khoảng 10 giây." },
  { q: "Đổi gói giữa chừng được không?", a: "Nâng lên gói cao hơn bất cứ lúc nào, phần ngày còn lại của gói cũ được trừ thẳng vào giá. Hạ gói thì đợi gói hiện tại hết hạn." },
  { q: "Tạo lại API key có mất gói không?", a: "Không. Gói gắn với tài khoản, key mới dùng tiếp gói cũ ngay." },
];

export function formatVnd(n: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(n)}đ`;
}
