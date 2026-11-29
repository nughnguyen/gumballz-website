import { NextResponse } from "next/server";
import { requireAdmin } from "@/app/utils/adminAuth";
import { serverSupabase } from "@/app/utils/supabaseServer";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ success: false }, { status: 403 });
  const params = new URL(request.url).searchParams;
  const q = (params.get("q") || "").trim();
  const page = Math.max(1, Number(params.get("page") || "1") || 1);
  const pageSize = Math.min(100, Math.max(10, Number(params.get("pageSize") || "50") || 50));

  const { data: accounts, count, error: accountsError } = await serverSupabase
    .from("wallet_accounts")
    .select("user_id,balance,created_at,updated_at", { count: "exact" })
    .order("balance", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1);
  if (accountsError) return NextResponse.json({ success: false, error: "Không tải được ví tiền." }, { status: 503 });

  const { data: ledger, error: ledgerError } = await serverSupabase
    .from("wallet_ledger")
    .select("id,user_id,transaction_id,entry_type,amount,description,created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (ledgerError) return NextResponse.json({ success: false, error: "Không tải được sổ ví." }, { status: 503 });

  // Top-ups are the wallet_topup transactions (the credit_wallet_topup trigger
  // moves them into wallet_accounts + wallet_ledger once they succeed).
  let topups: Array<{ id: string; user_id: string | null; amount: number; status: string; description: string | null; created_at: string }> = [];
  let topupQuery = serverSupabase
    .from("transactions")
    .select("id,user_id,amount,status,description,created_at")
    .eq("metadata->>type", "wallet_topup")
    .order("created_at", { ascending: false })
    .limit(100);
  if (q) topupQuery = topupQuery.ilike("description", `%${q.replace(/[%*,]/g, "")}%`);
  const { data: topupData, error: topupError } = await topupQuery;
  if (topupError) return NextResponse.json({ success: false, error: "Không tải được lịch sử nạp ví." }, { status: 503 });
  topups = (topupData || []) as typeof topups;

  // Total balance must cover ALL wallets, not just the current page.
  let totalBalance = 0;
  for (let offset = 0; ; offset += 1000) {
    const { data: balanceRows, error: balanceError } = await serverSupabase
      .from("wallet_accounts")
      .select("balance")
      .range(offset, offset + 999);
    if (balanceError) return NextResponse.json({ success: false, error: "Không tải được ví tiền." }, { status: 503 });
    totalBalance += (balanceRows || []).reduce((sum, a) => sum + Number(a.balance || 0), 0);
    if (!balanceRows || balanceRows.length < 1000) break;
  }
  return NextResponse.json(
    {
      success: true,
      stats: {
        totalBalance,
        accounts: count || 0,
        topupSuccess: topups.filter((t) => t.status === "success").reduce((s, t) => s + Number(t.amount || 0), 0),
        topupPending: topups.filter((t) => t.status === "pending").length,
      },
      accounts: accounts || [],
      totalAccounts: count || 0,
      ledger: ledger || [],
      topups,
      page,
      pageSize,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
