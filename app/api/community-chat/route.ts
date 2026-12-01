import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/app/utils/adminAuth";
import { checkRateLimit, rateLimitResponse } from "@/app/utils/rateLimit";
import { serverSupabase } from "@/app/utils/supabaseServer";

export const dynamic = "force-dynamic";

export type CommunityChatMessage = {
  id: string;
  user_id: string;
  display_name: string;
  body: string;
  created_at: string;
};

const MAX_BODY = 500;
const LIMIT = 50;
// Chong spam kieu bam lien tuc: toi da 1 tin / 3 giay / nguoi (best-effort,
// bo nho tien trinh — gioi han cung van nam o RLS + checkRateLimit cua repo).
const SEND_COOLDOWN_MS = 3000;
const lastSentAt = new Map<string, number>();

function isTableMissing(error: { code?: string } | null): boolean {
  return !!error && error.code === "42P01";
}

function displayNameOf(user: { email?: string; user_metadata?: Record<string, unknown> }): string {
  const meta = user.user_metadata ?? {};
  const fromMeta = typeof meta.display_name === "string" && meta.display_name.trim()
    ? meta.display_name.trim()
    : typeof meta.full_name === "string" && meta.full_name.trim()
      ? meta.full_name.trim()
      : "";
  if (fromMeta) return fromMeta.slice(0, 60);
  const email = user.email ?? "";
  const local = email.split("@")[0]?.trim();
  return local ? local.slice(0, 60) : "Người dùng";
}

/** 50 tin moi nhat, tra theo thu tu cu -> moi de trang hien tu tren xuong duoi. */
export async function GET() {
  const { data, error } = await serverSupabase
    .from("community_chat_messages")
    .select("id,user_id,display_name,body,created_at")
    .order("created_at", { ascending: false })
    .limit(LIMIT);
  if (error) {
    // Bang chua duoc tao (admin chua chay migration): tra rong + co bao
    // de trang hien ghi chu than thien thay vi loi 503.
    if (isTableMissing(error)) {
      return NextResponse.json({ success: true, data: [], tableMissing: true }, { headers: { "Cache-Control": "no-store" } });
    }
    return NextResponse.json({ success: false, error: "Không tải được chat cộng đồng." }, { status: 503 });
  }
  const messages = (data ?? []).slice().reverse() as CommunityChatMessage[];
  return NextResponse.json({ success: true, data: messages, tableMissing: false }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ success: false, error: "Đăng nhập để chat." }, { status: 401 });
  const rate = await checkRateLimit(request, "community-chat-post", 10, 60);
  if (!rate.allowed) return rateLimitResponse(rate);
  const now = Date.now();
  const prev = lastSentAt.get(user.id) ?? 0;
  if (now - prev < SEND_COOLDOWN_MS) {
    return NextResponse.json({ success: false, error: "Bạn gửi tin quá nhanh, chờ vài giây rồi gửi lại." }, { status: 429 });
  }
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: "Nội dung không hợp lệ." }, { status: 400 });
  }
  const raw = (payload as Record<string, unknown> | null)?.body;
  if (typeof raw !== "string") return NextResponse.json({ success: false, error: "Nội dung không hợp lệ." }, { status: 400 });
  const body = raw.trim();
  if (!body) return NextResponse.json({ success: false, error: "Nhập nội dung tin nhắn trước khi gửi." }, { status: 400 });
  if (body.length > MAX_BODY) return NextResponse.json({ success: false, error: `Tin nhắn tối đa ${MAX_BODY} ký tự.` }, { status: 400 });
  const { data, error } = await serverSupabase
    .from("community_chat_messages")
    .insert({ user_id: user.id, display_name: displayNameOf(user), body })
    .select("id,user_id,display_name,body,created_at")
    .single();
  if (error) {
    if (isTableMissing(error)) {
      return NextResponse.json({ success: false, error: "Chat cộng đồng chưa được bật. Nhờ admin chạy file supabase_community_chat_migration.sql trên Supabase." }, { status: 503 });
    }
    return NextResponse.json({ success: false, error: "Không gửi được tin nhắn." }, { status: 503 });
  }
  lastSentAt.set(user.id, now);
  return NextResponse.json({ success: true, data: data as CommunityChatMessage }, { headers: { "Cache-Control": "no-store" } });
}
