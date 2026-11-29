import { NextResponse } from "next/server";
import { requireAdmin } from "@/app/utils/adminAuth";
import { getServerSupabase, serverSupabase } from "@/app/utils/supabaseServer";

export const dynamic = "force-dynamic";

type TxRow = { user_id: string | null; amount: number; status: string; created_at: string };

function serviceConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY));
}

export async function GET(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ success: false }, { status: 403 });
  const params = new URL(request.url).searchParams;
  const q = (params.get("q") || "").trim().toLowerCase();
  const page = Math.max(1, Number(params.get("page") || "1") || 1);
  const pageSize = Math.min(100, Math.max(10, Number(params.get("pageSize") || "50") || 50));

  // Aggregate every transaction per customer (same paging pattern as /api/admin/stats).
  const totals = new Map<string, { spent: number; orders: number; lastOrder: string }>();
  const pageRows = 1000;
  for (let offset = 0; ; offset += pageRows) {
    const { data, error } = await serverSupabase
      .from("transactions")
      .select("user_id,amount,status,created_at")
      .order("created_at", { ascending: false })
      .range(offset, offset + pageRows - 1);
    if (error) return NextResponse.json({ success: false, error: "Không tải được người dùng." }, { status: 503 });
    for (const row of (data || []) as TxRow[]) {
      if (!row.user_id) continue;
      const entry = totals.get(row.user_id) || { spent: 0, orders: 0, lastOrder: row.created_at };
      entry.orders += 1;
      if (row.status === "success") entry.spent += Number(row.amount || 0);
      if (row.created_at > entry.lastOrder) entry.lastOrder = row.created_at;
      totals.set(row.user_id, entry);
    }
    if (!data || data.length < pageRows) break;
  }

  // Auth users (email, created_at, ban state) — only possible with the service key.
  const authById = new Map<string, { email: string; createdAt: string; lastSignInAt: string | null; banned: boolean }>();
  let authAvailable = false;
  if (serviceConfigured()) {
    try {
      const admin = getServerSupabase();
      let authPage = 1;
      for (;;) {
        const { data, error } = await admin.auth.admin.listUsers({ page: authPage, perPage: 100 });
        if (error || !data) break;
        authAvailable = true;
        for (const user of data.users) {
          const bannedUntil = (user as unknown as { banned_until?: string | null }).banned_until;
          authById.set(user.id, {
            email: user.email || "",
            createdAt: user.created_at,
            lastSignInAt: user.last_sign_in_at || null,
            banned: Boolean(bannedUntil && new Date(bannedUntil) > new Date()),
          });
        }
        if (data.users.length < 100) break;
        authPage += 1;
      }
    } catch {
      authAvailable = false;
    }
  }

  const ids = new Set([...totals.keys(), ...authById.keys()]);
  let users = [...ids].map((id) => {
    const auth = authById.get(id);
    const agg = totals.get(id) || { spent: 0, orders: 0, lastOrder: auth?.createdAt || "" };
    return {
      id,
      email: auth?.email || "",
      createdAt: auth?.createdAt || "",
      lastSignInAt: auth?.lastSignInAt || null,
      banned: auth?.banned || false,
      totalSpent: agg.spent,
      orderCount: agg.orders,
      lastOrder: agg.lastOrder,
    };
  });
  users.sort((a, b) => (b.lastOrder || "").localeCompare(a.lastOrder || ""));
  if (q) users = users.filter((u) => u.email.toLowerCase().includes(q) || u.id.toLowerCase().includes(q));
  const total = users.length;
  users = users.slice((page - 1) * pageSize, page * pageSize);
  return NextResponse.json(
    { success: true, data: users, total, page, pageSize, authAvailable },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ success: false }, { status: 403 });
  if (!serviceConfigured()) {
    return NextResponse.json(
      { success: false, error: "Chưa cấu hình SUPABASE_SERVICE_KEY nên không thể khóa/mở tài khoản." },
      { status: 503 },
    );
  }
  const body = await request.json().catch(() => null);
  const userId = typeof body?.userId === "string" ? body.userId : "";
  const action = body?.action;
  if (!userId || !["ban", "unban"].includes(action)) {
    return NextResponse.json({ success: false, error: "Yêu cầu không hợp lệ." }, { status: 400 });
  }
  try {
    const admin = getServerSupabase();
    const { error } = await admin.auth.admin.updateUserById(
      userId,
      action === "ban" ? { ban_duration: "87600h" } : { ban_duration: "none" },
    );
    if (error) return NextResponse.json({ success: false, error: "Không cập nhật được tài khoản." }, { status: 503 });
    return NextResponse.json({ success: true, banned: action === "ban" });
  } catch {
    return NextResponse.json({ success: false, error: "Không cập nhật được tài khoản." }, { status: 503 });
  }
}
