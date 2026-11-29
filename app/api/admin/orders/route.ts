import { NextResponse } from "next/server";
import { requireAdmin } from "@/app/utils/adminAuth";
import { serverSupabase } from "@/app/utils/supabaseServer";

export const dynamic = "force-dynamic";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const statuses = ["pending", "success", "failed", "expired", "late_payment", "ignored_code_not_found"];

export async function GET(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ success: false }, { status: 403 });
  const params = new URL(request.url).searchParams;
  const status = params.get("status") || "";
  const type = params.get("type") || "";
  const q = (params.get("q") || "").trim();
  const page = Math.max(1, Number(params.get("page") || "1") || 1);
  const pageSize = Math.min(100, Math.max(10, Number(params.get("pageSize") || "50") || 50));

  let query = serverSupabase
    .from("transactions")
    .select("id,user_id,amount,status,method,description,metadata,created_at", { count: "exact" })
    .order("created_at", { ascending: false });
  if (status && statuses.includes(status)) query = query.eq("status", status);
  if (type) query = query.eq("metadata->>type", type);
  if (q) {
    if (uuidPattern.test(q)) query = query.eq("id", q);
    // user_id is a uuid column: ilike on it errors in PostgREST, so only
    // search the text description here (exact uuid match handled above).
    // Strip % , and * so the PostgREST or-filter syntax cannot break.
    else query = query.ilike("description", `%${q.replace(/[%*,]/g, "")}%`);
  }
  const from = (page - 1) * pageSize;
  const { data, count, error } = await query.range(from, from + pageSize - 1);
  if (error) return NextResponse.json({ success: false, error: "Không tải được đơn hàng." }, { status: 503 });
  return NextResponse.json(
    { success: true, data: data || [], total: count || 0, page, pageSize },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
