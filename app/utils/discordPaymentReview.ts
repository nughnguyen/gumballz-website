const ADMIN_DISCORD_ID = "561443914062757908";
const COMPONENTS_V2_FLAG = 32768;

type ReviewNotice = {
  userId: string | null;
  amount: number;
  orderCode: string;
  transactionId: string;
  status: "pending" | "approved" | "rejected" | "late";
  timestamp: string;
  /** Set for payments auto-completed by the iPhone webhook: the message must
   *  NOT say the order is waiting for approval — there is nothing to approve. */
  autoCompleted?: boolean;
  /** Which channel auto-completed the payment (wording only). Defaults to
   *  the iPhone webhook; other gateways pass their own key. */
  autoCompletedVia?: "iphone" | "payos" | "sepay" | "vnpay" | "momo";
};

const AUTO_COMPLETED_VIA_LABEL: Record<NonNullable<ReviewNotice["autoCompletedVia"]>, string> = {
  iphone: "webhook iPhone",
  payos: "PayOS",
  sepay: "SePay",
  vnpay: "VNPay",
  momo: "MoMo",
};

/** Vang gold — mau sang trong CHUNG cho moi thong bao Discord (mua acc
 *  game, mua san pham, don cho duyet, don den muon, don tu dong hoan tat):
 *  tat ca deu tag admin. Rieng don bi tu choi dung mau do 0xed5967. */
const GOLD_ACCENT = 0xD4AF37;

function cleanCell(value: string, maxLength = 120): string {
  return value.replace(/[\r\n`]/g, " ").replace(/\s+/g, " ").trim().slice(0, maxLength) || "—";
}

function alignedRows(rows: Array<[string, string]>): string {
  const width = Math.max(...rows.map(([label]) => label.length));
  return rows.map(([label, value]) => `${label.padEnd(width, " ")} : ${cleanCell(value)}`).join("\n");
}

function displayTime(timestamp: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(timestamp));
}

export function buildDiscordPaymentReviewPayload(notice: ReviewNotice) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  const bannerUrl = process.env.DISCORD_PAYMENT_REVIEW_BANNER_URL;
  const time = displayTime(notice.timestamp);
  const states = {
    pending: { title: "👑 Đơn giao dịch đang chờ duyệt", footer: "Chờ duyệt", color: GOLD_ACCENT },
    late: { title: "👑 Giao dịch đến muộn — cần kiểm tra", footer: "Đến muộn", color: GOLD_ACCENT },
    approved: {
      title: notice.autoCompleted ? "👑 Đơn giao dịch đã tự động hoàn tất" : "👑 Đơn giao dịch đã được duyệt",
      footer: notice.autoCompleted ? "Tự động hoàn tất" : "Đã duyệt",
      color: GOLD_ACCENT,
    },
    rejected: { title: "Đơn giao dịch đã bị từ chối", footer: "Đã từ chối", color: 0xed5967 },
  } as const;
  const state = states[notice.status];
  const pingText = notice.autoCompleted
    ? `<@${ADMIN_DISCORD_ID}> 👑 Đơn đã tự động hoàn tất qua ${AUTO_COMPLETED_VIA_LABEL[notice.autoCompletedVia ?? "iphone"]}.`
    : notice.status === "late"
      ? `<@${ADMIN_DISCORD_ID}> Có giao dịch đến muộn cần bạn kiểm tra.`
      : notice.status === "pending"
        ? `<@${ADMIN_DISCORD_ID}> Có đơn giao dịch đang chờ bạn duyệt.`
        : notice.status === "approved"
          ? `<@${ADMIN_DISCORD_ID}> Đơn giao dịch đã được duyệt.`
          : `<@${ADMIN_DISCORD_ID}> Đơn giao dịch đã bị từ chối.`;
  const details = alignedRows([
    ["Người gửi", notice.userId ? `Tài khoản ${notice.userId}` : "Khách"],
    ["Số tiền", `${Number(notice.amount).toLocaleString("vi-VN")}đ`],
    ["Thời gian", time],
    ["Trạng thái", state.footer],
  ]);
  const components: Array<Record<string, unknown>> = [
    { type: 10, content: pingText },
    {
      type: 17,
      accent_color: state.color,
      components: [
        {
          type: 9,
          components: [{ type: 10, content: "**👑 GumballZ Hub**" }],
          ...(appUrl ? { accessory: { type: 11, media: { url: `${appUrl}/logo.png` }, description: "GumballZ Hub" } } : {}),
        },
        { type: 10, content: `\`\`\`\n${state.title}\n\`\`\`` },
        {
          type: 10,
          content: `${notice.autoCompleted
            ? `Thanh toán đã tự động hoàn tất qua ${AUTO_COMPLETED_VIA_LABEL[notice.autoCompletedVia ?? "iphone"]}. Sản phẩm sẽ được giao khi khách kiểm tra giao dịch, ví nạp đã được cộng tiền.`
            : notice.status === "late"
              ? "Tiền đã đến nhưng quá 10 phút so với lúc tạo đơn. Vào trang admin để kiểm tra và xử lý đơn."
              : notice.status === "pending"
              ? "Có người vừa chuyển khoản. Vào trang admin để xử lý đơn."
              : "Trạng thái giao dịch đã được cập nhật trong trang admin."}${appUrl ? `\n[Mở trang Quản trị](${appUrl}/admin)` : ""}`,
        },
        { type: 14, divider: true, spacing: 1 },
        { type: 10, content: `\`\`\`\n${details}\n\`\`\`` },
        { type: 10, content: `**Nội dung chuyển khoản / mã đơn**\n\`\`\`\n${cleanCell(notice.orderCode, 200)}\n\`\`\`` },
        { type: 10, content: `**Mã giao dịch**\n\`\`\`\n${cleanCell(notice.transactionId, 80)}\n\`\`\`` },
        { type: 14, divider: true, spacing: 1 },
        ...(bannerUrl ? [{ type: 12, items: [{ media: { url: bannerUrl }, description: "GumballZ Hub" }] }] : []),
        { type: 10, content: `-# 👑 GumballZ Hub · ${state.footer} · ${time}` },
      ],
    },
  ];

  return {
    flags: COMPONENTS_V2_FLAG,
    components,
    allowed_mentions: { parse: [], users: [ADMIN_DISCORD_ID] },
  };
}

export function discordWebhookUrlWithComponents(rawUrl: string, messageId?: string): URL {
  const url = new URL(rawUrl);
  url.searchParams.set("with_components", "true");
  if (messageId) {
    url.searchParams.delete("wait");
    url.pathname = `${url.pathname.replace(/\/$/, "")}/messages/${encodeURIComponent(messageId)}`;
  } else {
    url.searchParams.set("wait", "true");
  }
  return url;
}

export type GameAccountPurchaseNotice = {
  userId: string | null;
  userEmail?: string | null;
  amount: number;
  /** Mã đơn GZ... (transaction.description). */
  orderCode: string;
  transactionId: string;
  offerTitle: string;
  /** Loại acc: individual | community | mystery. */
  offerType: string;
  quantity: number;
  /** Mã túi mù (nếu có). */
  packCode?: string | null;
  /** Ví | Chuyển khoản | PayOS. */
  paidVia: string;
  /** 'auto' (giao ngay) hay 'manual' (chờ admin chuẩn bị acc). */
  fulfillment: "auto" | "manual";
  timestamp: string;
};

const GAME_ACCOUNT_TYPE_LABELS: Record<string, string> = {
  individual: "Acc lẻ",
  community: "Acc cộng đồng",
  mystery: "Túi mù",
};

/** Discord cho admin khi có người vừa mua acc game: mã đơn, loại acc,
 *  mã giao dịch để đối chiếu. Dùng chung webhook review thanh toán.
 *  Mẫu RIÊNG sang trọng: viền vàng gold + vương miện, khác hẳn mẫu mua
 *  sản phẩm thường (xanh lá) và mẫu duyệt đơn (vàng thường). */
export function buildDiscordGameAccountPurchasePayload(notice: GameAccountPurchaseNotice) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  const bannerUrl = process.env.DISCORD_PAYMENT_REVIEW_BANNER_URL;
  const time = displayTime(notice.timestamp);
  const details = alignedRows([
    ["Người mua", notice.userEmail || (notice.userId ? `Tài khoản ${notice.userId}` : "Khách")],
    ["Tài khoản", notice.offerTitle],
    ["Loại acc", GAME_ACCOUNT_TYPE_LABELS[notice.offerType] || notice.offerType],
    ["Số lượng", String(notice.quantity)],
    ["Số tiền", `${Number(notice.amount).toLocaleString("vi-VN")}đ`],
    ["Thanh toán", notice.paidVia],
    ["Giao acc", notice.fulfillment === "manual" ? "Chờ admin chuẩn bị" : "Tự động"],
    ["Thời gian", time],
  ]);
  const components: Array<Record<string, unknown>> = [
    {
      type: 10,
      content: `<@${ADMIN_DISCORD_ID}> 👑 Có người vừa mua acc game${notice.fulfillment === "manual" ? " — cần bạn chuẩn bị acc để giao." : "."}`,
    },
    {
      type: 17,
      accent_color: GOLD_ACCENT,
      components: [
        {
          type: 9,
          components: [{ type: 10, content: "**👑 GumballZ Hub**" }],
          ...(appUrl ? { accessory: { type: 11, media: { url: `${appUrl}/logo.png` }, description: "GumballZ Hub" } } : {}),
        },
        { type: 10, content: "```\n👑 ĐƠN MUA TÀI KHOẢN GAME\n```" },
        {
          type: 10,
          content: notice.fulfillment === "manual"
            ? `Khách đã thanh toán xong, kho tự động hết acc. Vào trang admin để nhập TK/MK và giao acc cho khách.${appUrl ? `\n[Mở trang Quản trị](${appUrl}/admin/orders)` : ""}`
            : `Acc đã được giao tự động cho khách.${appUrl ? `\n[Mở trang Quản trị](${appUrl}/admin/orders)` : ""}`,
        },
        { type: 14, divider: true, spacing: 1 },
        { type: 10, content: `\`\`\`\n${details}\n\`\`\`` },
        { type: 10, content: `**Mã đơn**\n\`\`\`\n${cleanCell(notice.orderCode, 200)}\n\`\`\`` },
        ...(notice.packCode ? [{ type: 10, content: `**Mã túi**\n\`\`\`\n${cleanCell(notice.packCode, 80)}\n\`\`\`` }] : []),
        { type: 10, content: `**Mã giao dịch**\n\`\`\`\n${cleanCell(notice.transactionId, 80)}\n\`\`\`` },
        { type: 14, divider: true, spacing: 1 },
        ...(bannerUrl ? [{ type: 12, items: [{ media: { url: bannerUrl }, description: "GumballZ Hub" }] }] : []),
        { type: 10, content: `-# 👑 GumballZ Hub · Tài khoản game cao cấp · ${time}` },
      ],
    },
  ];
  return {
    flags: COMPONENTS_V2_FLAG,
    components,
    allowed_mentions: { parse: [], users: [ADMIN_DISCORD_ID] },
  };
}

/** Gửi thông báo mua acc game về Discord. Best-effort: không bao giờ throw,
 *  không được làm hỏng luồng mua hàng. */
export async function notifyGameAccountPurchase(notice: GameAccountPurchaseNotice): Promise<void> {
  const discordWebhookUrl = process.env.DISCORD_PAYMENT_REVIEW_WEBHOOK_URL;
  if (!discordWebhookUrl) return;
  try {
    const response = await fetch(discordWebhookUrlWithComponents(discordWebhookUrl), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildDiscordGameAccountPurchasePayload(notice)),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) console.error("Game account purchase Discord notification failed:", response.status);
  } catch (error) {
    console.error("Game account purchase Discord notification failed:", error);
  }
}

export type ProductPurchaseNotice = {
  userId: string | null;
  userEmail?: string | null;
  productTitle: string;
  /** Loai san pham: key | game_account | external_game_account | product ... */
  category?: string | null;
  amount: number;
  /** Ma don GZ... (transaction.description). */
  orderCode: string;
  transactionId: string;
  /** Vi | Chuyen khoan. */
  paidVia: string;
  quantity?: number;
  timestamp: string;
};

const PRODUCT_CATEGORY_LABELS: Record<string, string> = {
  key: "Key",
  game_account: "Tài khoản game",
  external_game_account: "Acc ngoài",
  product: "Sản phẩm",
  tool: "Công cụ",
  coiz: "Nạp Coiz",
};

/** Discord cho admin khi có người vừa mua sản phẩm thành công (trả ví,
 *  sản phẩm miễn phí). Mẫu sang trọng viền vàng gold + vương miện, giống
 *  mẫu mua acc game — LUÔN TAG ADMIN. Dùng chung webhook review thanh toán. */
export function buildDiscordProductPurchasePayload(notice: ProductPurchaseNotice) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  const bannerUrl = process.env.DISCORD_PAYMENT_REVIEW_BANNER_URL;
  const time = displayTime(notice.timestamp);
  const details = alignedRows([
    ["Người mua", notice.userEmail || (notice.userId ? `Tài khoản ${notice.userId}` : "Khách")],
    ["Sản phẩm", notice.productTitle],
    ["Loại", PRODUCT_CATEGORY_LABELS[notice.category || ""] || notice.category || "Sản phẩm"],
    ...(notice.quantity && notice.quantity > 1 ? [["Số lượng", String(notice.quantity)] as [string, string]] : []),
    ["Số tiền", `${Number(notice.amount).toLocaleString("vi-VN")}đ`],
    ["Thanh toán", notice.paidVia],
    ["Thời gian", time],
  ]);
  const components: Array<Record<string, unknown>> = [
    {
      type: 10,
      content: `<@${ADMIN_DISCORD_ID}> 👑 Có người vừa mua hàng thành công.`,
    },
    {
      type: 17,
      accent_color: GOLD_ACCENT,
      components: [
        {
          type: 9,
          components: [{ type: 10, content: "**👑 GumballZ Hub**" }],
          ...(appUrl ? { accessory: { type: 11, media: { url: `${appUrl}/logo.png` }, description: "GumballZ Hub" } } : {}),
        },
        { type: 10, content: "```\n👑 ĐƠN MUA HÀNG THÀNH CÔNG\n```" },
        {
          type: 10,
          content: `Khách đã thanh toán thành công và nhận sản phẩm ngay.${appUrl ? `\n[Mở trang Quản trị](${appUrl}/admin/orders)` : ""}`,
        },
        { type: 14, divider: true, spacing: 1 },
        { type: 10, content: `\`\`\`\n${details}\n\`\`\`` },
        { type: 10, content: `**Mã đơn**\n\`\`\`\n${cleanCell(notice.orderCode, 200)}\n\`\`\`` },
        { type: 10, content: `**Mã giao dịch**\n\`\`\`\n${cleanCell(notice.transactionId, 80)}\n\`\`\`` },
        { type: 14, divider: true, spacing: 1 },
        ...(bannerUrl ? [{ type: 12, items: [{ media: { url: bannerUrl }, description: "GumballZ Hub" }] }] : []),
        { type: 10, content: `-# 👑 GumballZ Hub · Mua hàng thành công · ${time}` },
      ],
    },
  ];
  return {
    flags: COMPONENTS_V2_FLAG,
    components,
    allowed_mentions: { parse: [], users: [ADMIN_DISCORD_ID] },
  };
}

/** Gửi thông báo mua sản phẩm thành công về Discord. Best-effort: không
 *  bao giờ throw, không được làm hỏng luồng mua hàng. */
export async function notifyProductPurchase(notice: ProductPurchaseNotice): Promise<void> {
  const discordWebhookUrl = process.env.DISCORD_PAYMENT_REVIEW_WEBHOOK_URL;
  if (!discordWebhookUrl) return;
  try {
    const response = await fetch(discordWebhookUrlWithComponents(discordWebhookUrl), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildDiscordProductPurchasePayload(notice)),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) console.error("Product purchase Discord notification failed:", response.status);
  } catch (error) {
    console.error("Product purchase Discord notification failed:", error);
  }
}

export type AutoCompletedTransactionNotice = {
  userId: string | null;
  amount: number;
  orderCode: string;
  transactionId: string;
  metadata: Record<string, unknown>;
  /** Trang thai vua flip: success (hoan tat) hay late_payment (den muon, can admin kiem tra). */
  status: "success" | "late_payment";
  /** Cong thanh toan vua xac nhan: SePay | VNPay | MoMo. */
  via: "sepay" | "vnpay" | "momo";
};

/** Discord cho don chuyen khoan vua duoc SePay/VNPay/MoMo xac nhan — giong webhook iPhone:
 *  tat ca deu embed vang gold sang trong + TAG ADMIN (don den muon, don hoan
 *  tat dung han, don mua acc game deu bao admin); don mua acc game gui mau
 *  vang gold rieng. Chi goi SAU khi UPDATE da doi status pending ->
 *  success/late_payment (coi nhu dedupe, tranh thong bao trung khi webhook gui
 *  lap). Best-effort, khong bao gio throw. */
export async function notifyAutoCompletedTransaction(notice: AutoCompletedTransactionNotice): Promise<void> {
  const discordWebhookUrl = process.env.DISCORD_PAYMENT_REVIEW_WEBHOOK_URL;
  if (!discordWebhookUrl) return;
  try {
    if (notice.status === "late_payment") {
      const response = await fetch(discordWebhookUrlWithComponents(discordWebhookUrl), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          buildDiscordPaymentReviewPayload({
            userId: notice.userId,
            amount: notice.amount,
            orderCode: notice.orderCode,
            transactionId: notice.transactionId,
            status: "late",
            timestamp: new Date().toISOString(),
          }),
        ),
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) console.error(`${notice.via} webhook Discord notification failed:`, response.status);
      return;
    }
    if (notice.metadata?.type === "game_account_offer_purchase") {
      await notifyGameAccountPurchase({
        userId: notice.userId,
        amount: notice.amount,
        orderCode: notice.orderCode,
        transactionId: notice.transactionId,
        offerTitle: typeof notice.metadata?.offer_title === "string" ? notice.metadata.offer_title : "Tài khoản game",
        offerType: typeof notice.metadata?.offer_type === "string" ? notice.metadata.offer_type : "individual",
        quantity: typeof notice.metadata?.quantity === "number" ? notice.metadata.quantity : 1,
        packCode: typeof notice.metadata?.pack_code === "string" ? notice.metadata.pack_code : null,
        paidVia: "Chuyển khoản",
        fulfillment: notice.metadata?.fulfillment === "manual" ? "manual" : "auto",
        timestamp: new Date().toISOString(),
      });
      return;
    }
    const response = await fetch(discordWebhookUrlWithComponents(discordWebhookUrl), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        buildDiscordPaymentReviewPayload({
          userId: notice.userId,
          amount: notice.amount,
          orderCode: notice.orderCode,
          transactionId: notice.transactionId,
          status: "approved",
          autoCompleted: true,
          autoCompletedVia: notice.via,
          timestamp: new Date().toISOString(),
        }),
      ),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) console.error(`${notice.via} webhook Discord notification failed:`, response.status);
  } catch (error) {
    console.error(`${notice.via} webhook Discord notification failed:`, error);
  }
}
