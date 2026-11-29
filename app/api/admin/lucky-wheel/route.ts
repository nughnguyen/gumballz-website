import { NextResponse } from "next/server";
import { requireAdmin } from "@/app/utils/adminAuth";
import { serverSupabase } from "@/app/utils/supabaseServer";

export const dynamic = "force-dynamic";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Segment = { label: string; type: string; color?: string; weight?: number; amount?: number; offer_id?: string };

function validSegments(input: unknown): { ok: true; segments: Segment[] } | { ok: false; error: string } {
  if (!Array.isArray(input)) return { ok: false, error: "Danh sách giải thưởng không hợp lệ." };
  const segments: Segment[] = [];
  for (const raw of input as Array<Record<string, unknown>>) {
    if (!raw || typeof raw !== "object") return { ok: false, error: "Mỗi giải thưởng phải là một đối tượng." };
    const label = typeof raw.label === "string" ? raw.label.trim() : "";
    const type = raw.type;
    if (!label || label.length > 60) return { ok: false, error: "Mỗi giải thưởng cần tên (tối đa 60 ký tự)." };
    if (type !== "wallet" && type !== "account") return { ok: false, error: "Loại giải thưởng phải là wallet hoặc account." };
    const weight = Number(raw.weight);
    if (!Number.isFinite(weight) || weight <= 0) return { ok: false, error: `Giải "${label}" cần tỉ lệ (weight) lớn hơn 0.` };
    const color = typeof raw.color === "string" && raw.color ? raw.color.slice(0, 20) : "#2563eb";
    if (type === "wallet") {
      const amount = Number(raw.amount);
      if (!Number.isFinite(amount) || amount < 0) return { ok: false, error: `Giải "${label}" cần số tiền ví (amount) từ 0 trở lên.` };
      segments.push({ label, type, color, weight, amount });
    } else {
      const offerId = typeof raw.offer_id === "string" ? raw.offer_id.trim() : "";
      if (!uuidPattern.test(offerId)) return { ok: false, error: `Giải "${label}" cần offer_id hợp lệ của tài khoản game.` };
      segments.push({ label, type, color, weight, offer_id: offerId });
    }
  }
  return { ok: true, segments };
}

export async function GET(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ success: false }, { status: 403 });
  const { data: config, error } = await serverSupabase
    .from("lucky_wheel_config")
    .select("is_enabled,spin_cost_vnd,segments,updated_at")
    .eq("id", true)
    .maybeSingle();
  if (error) return NextResponse.json({ success: false, error: "Không tải được cấu hình vòng quay." }, { status: 503 });
  const { data: spins, error: spinsError } = await serverSupabase
    .from("lucky_wheel_spins")
    .select("id,user_id,prize_type,prize_label,prize_amount,offer_id,transaction_id,created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (spinsError) return NextResponse.json({ success: false, error: "Không tải được lịch sử quay." }, { status: 503 });
  const offerIds = [...new Set((spins || []).map((s) => s.offer_id).filter((id): id is string => Boolean(id)))];
  const offerTitles: Record<string, string> = {};
  if (offerIds.length) {
    const { data: offers } = await serverSupabase.from("game_account_offers").select("id,title").in("id", offerIds);
    for (const offer of offers || []) offerTitles[offer.id] = offer.title;
  }
  return NextResponse.json(
    { success: true, config: config || { is_enabled: false, spin_cost_vnd: 0, segments: [] }, spins: spins || [], offerTitles },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function PATCH(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ success: false }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ success: false, error: "Yêu cầu không hợp lệ." }, { status: 400 });
  const isEnabled = body.is_enabled === true;
  const spinCost = Number(body.spin_cost_vnd);
  if (!Number.isFinite(spinCost) || spinCost < 0) {
    return NextResponse.json({ success: false, error: "Phí mỗi lượt quay phải là số từ 0 trở lên." }, { status: 400 });
  }
  const checked = validSegments(body.segments);
  if (!checked.ok) return NextResponse.json({ success: false, error: checked.error }, { status: 400 });

  // Account prizes must point at a real, active individual offer with stock.
  const accountOffers = checked.segments.filter((s) => s.type === "account").map((s) => s.offer_id as string);
  if (accountOffers.length) {
    const { data: offers, error } = await serverSupabase
      .from("game_account_offers")
      .select("id,is_active,offer_type")
      .in("id", [...new Set(accountOffers)]);
    if (error) return NextResponse.json({ success: false, error: "Không kiểm tra được tài khoản game." }, { status: 503 });
    const found = new Map((offers || []).map((o) => [o.id, o]));
    for (const offerId of accountOffers) {
      const offer = found.get(offerId);
      if (!offer || !offer.is_active || offer.offer_type !== "individual") {
        return NextResponse.json({ success: false, error: "Giải account phải trỏ tới offer individual đang bán." }, { status: 400 });
      }
    }
    const { data: stock, error: stockError } = await serverSupabase
      .from("game_account_inventory")
      .select("offer_id")
      .in("offer_id", [...new Set(accountOffers)])
      .eq("status", "available");
    if (stockError) return NextResponse.json({ success: false, error: "Không kiểm tra được kho tài khoản." }, { status: 503 });
    const withStock = new Set((stock || []).map((row) => row.offer_id));
    for (const offerId of accountOffers) {
      if (!withStock.has(offerId)) {
        return NextResponse.json({ success: false, error: "Một giải account đang trỏ tới offer đã hết hàng." }, { status: 400 });
      }
    }
  }

  const { error: updateError } = await serverSupabase
    .from("lucky_wheel_config")
    .update({ is_enabled: isEnabled, spin_cost_vnd: Math.floor(spinCost), segments: checked.segments, updated_at: new Date().toISOString() })
    .eq("id", true);
  if (updateError) return NextResponse.json({ success: false, error: "Không lưu được cấu hình vòng quay." }, { status: 503 });
  return NextResponse.json({ success: true });
}
