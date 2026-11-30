import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/app/utils/adminAuth";
import { checkRateLimit, rateLimitResponse } from "@/app/utils/rateLimit";
import { serverSupabase } from "@/app/utils/supabaseServer";
import { accountsForTransaction, readCommunityAccounts } from "@/app/utils/communityAccountFile";
import { notifyGameAccountPurchase } from "@/app/utils/discordPaymentReview";

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ success: false, error: "Đăng nhập để mua acc." }, { status: 401 });
  const rate = await checkRateLimit(request, "game-account-checkout", 8, 60);
  if (!rate.allowed) return rateLimitResponse(rate);
  const body = await request.json().catch(() => null);
  const offerId = typeof body?.offerId === "string" ? body.offerId : "";
  const packId = typeof body?.packId === "string" ? body.packId : null;
  const quantity = body?.quantity === undefined ? 1 : Number(body.quantity);
  const method = body?.paymentMethod;
  if (!/^[0-9a-f-]{36}$/i.test(offerId) || !Number.isSafeInteger(quantity) || quantity < 1 || !["wallet", "banking"].includes(method)) {
    return NextResponse.json({ success: false, error: "Yêu cầu mua hàng không hợp lệ." }, { status: 400 });
  }
  const { data: offer } = await serverSupabase.from("game_account_offers").select("id,title,offer_type,price_vnd,is_active").eq("id", offerId).eq("is_active", true).maybeSingle();
  if (!offer) return NextResponse.json({ success: false, error: "Mặt hàng không khả dụng." }, { status: 404 });
  if (offer.offer_type !== "community" && quantity !== 1) return NextResponse.json({ success: false, error: "Mặt hàng này chỉ mua được một tài khoản mỗi lượt." }, { status: 400 });
  let communityAccounts: { username: string; password: string }[] = [];
  if (offer.offer_type === "community") {
    try {
      communityAccounts = await readCommunityAccounts();
      // Kho file hết acc -> đơn giao thủ công (admin nhập TK/MK sau), không chặn mua.
      if (communityAccounts.length > 0 && quantity > communityAccounts.length) return NextResponse.json({ success: false, error: "Kho không đủ số lượng acc bạn chọn." }, { status: 409 });
    } catch {
      return NextResponse.json({ success: false, error: "Kho acc cộng đồng hiện không khả dụng." }, { status: 503 });
    }
  }
  const amount = Number(offer.price_vnd) * quantity;
  if (!Number.isSafeInteger(amount) || amount > 100_000_000) return NextResponse.json({ success: false, error: "Tổng thanh toán vượt giới hạn cho phép." }, { status: 400 });
  // Giao thủ công khi kho tự động hết acc: đơn vẫn tạo được (cần migration
  // manual-fulfillment), admin nhập TK/MK để giao sau. Kho còn acc thì giao tự động.
  let manual = false;
  if (offer.offer_type === "individual") {
    const { count } = await serverSupabase.from("game_account_inventory").select("id", { count: "exact", head: true }).eq("offer_id", offerId).eq("status", "available");
    manual = (count || 0) === 0;
  } else if (offer.offer_type === "community") {
    manual = communityAccounts.length === 0;
  }
  if (offer.offer_type === "mystery") {
    if (!packId || !/^[0-9a-f-]{36}$/i.test(packId)) return NextResponse.json({ success: false, error: "Không tìm thấy mã túi mù." }, { status: 400 });
    const { data: pack } = await serverSupabase.from("game_account_packs").select("id").eq("id", packId).eq("offer_id", offerId).eq("status", "available").maybeSingle();
    if (!pack) return NextResponse.json({ success: false, error: "Mã túi này vừa được mua hoặc không còn." }, { status: 409 });
  }
  if (method === "wallet") {
    const { data, error } = await serverSupabase.rpc("buy_game_account_offer_with_wallet", { p_user_id: user.id, p_offer_id: offerId, p_pack_id: packId, p_quantity: quantity, ...(manual ? { p_fulfillment: "manual" } : {}) });
    if (error) {
      // Đơn thủ công gọi RPC 5 tham số mà migration manual-fulfillment chưa chạy:
      if (manual && (error.code === "PGRST202" || /Could not find the function/i.test(error.message || ""))) {
        return NextResponse.json({ success: false, error: "Acc này hiện hết hàng trong kho tự động và giao thủ công chưa được bật — vui lòng liên hệ admin." }, { status: 409 });
      }
      const messages: Record<string, string> = { wallet_balance_insufficient: "Số dư ví không đủ.", game_account_offer_unavailable: "Mặt hàng không còn khả dụng.", game_account_pack_out_of_stock: "Mã túi này vừa được mua.", game_account_inventory_out_of_stock: "Kho không đủ số lượng acc bạn chọn.", invalid_game_account_quantity: "Số lượng acc không hợp lệ.", game_account_amount_too_large: "Tổng thanh toán vượt giới hạn cho phép." };
      return NextResponse.json({ success: false, error: messages[error.message] || "Thanh toán ví thất bại." }, { status: 409 });
    }
    const purchase = Array.isArray(data) ? data[0] : null;
    if (!purchase?.purchase_transaction_id) return NextResponse.json({ success: false, error: "Không thể hoàn tất thanh toán bằng ví." }, { status: 503 });
    // Đọc lại đơn để lấy mã đơn + acc đã giao (trigger ghi vào metadata).
    const { data: tx } = await serverSupabase.from("transactions").select("description,metadata").eq("id", purchase.purchase_transaction_id).maybeSingle();
    const txMeta = (tx?.metadata || {}) as Record<string, unknown>;
    const orderCode = typeof tx?.description === "string" ? tx.description : "";
    const delivery = !manual
      ? (offer.offer_type === "community"
        ? accountsForTransaction(communityAccounts, purchase.purchase_transaction_id, quantity)
        : (txMeta.game_account_delivery as { username: string; password: string } | undefined) || null)
      : null;
    await notifyGameAccountPurchase({
      userId: user.id,
      userEmail: typeof user.email === "string" ? user.email : null,
      amount,
      orderCode,
      transactionId: purchase.purchase_transaction_id,
      offerTitle: offer.title,
      offerType: offer.offer_type,
      quantity,
      packCode: typeof txMeta.pack_code === "string" ? txMeta.pack_code : null,
      paidVia: "Ví",
      fulfillment: manual ? "manual" : "auto",
      timestamp: new Date().toISOString(),
    });
    return NextResponse.json({ success: true, id: purchase.purchase_transaction_id, amount, paidWithWallet: true, balance: purchase.remaining_balance, orderCode, fulfillment: manual ? "manual" : "auto", delivery });
  }
  const content = `GZ${crypto.randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase()}`;
  const metadata = { type: "game_account_offer_purchase", offer_id: offer.id, offer_title: offer.title, offer_type: offer.offer_type, quantity, fulfillment: manual ? "manual" : "auto", ...(packId ? { pack_id: packId } : {}) };
  const { data: transaction, error } = await serverSupabase.from("transactions").insert({ user_id: user.id, amount, description: content, status: amount === 0 ? "success" : "pending", rewarded: amount === 0, method: "Banking", metadata }).select("id").single();
  if (error || !transaction) {
    if (error?.message.includes("out_of_stock")) return NextResponse.json({ success: false, error: "Kho không đủ số lượng acc bạn chọn." }, { status: 409 });
    return NextResponse.json({ success: false, error: "Không tạo được đơn hàng." }, { status: 500 });
  }
  return NextResponse.json({ success: true, id: transaction.id, amount, content, free: amount === 0, fulfillment: manual ? "manual" : "auto" });
}
