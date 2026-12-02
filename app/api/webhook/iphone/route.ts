import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { serverSupabase as supabase } from '@/app/utils/supabaseServer';
import { buildDiscordPaymentReviewPayload, discordWebhookUrlWithComponents, notifyGameAccountPurchase } from '@/app/utils/discordPaymentReview';
import { notifyUser } from '@/app/utils/notifyUser';
import { processIphoneNotification, type AutoCompletedNotice, type IphoneStore } from './process';

export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 20 * 1024;
const RATE_LIMIT = 30;
const RATE_WINDOW_MS = 60 * 60 * 1000;

const success = () => NextResponse.json({ success: true });

export async function GET() {
    return NextResponse.json({ success: true, message: 'iPhone Webhook is active' });
}

function constantTimeEqual(left: string, right: string) {
    const a = Buffer.from(left);
    const b = Buffer.from(right);
    return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Small in-memory per-IP limit (30/hr). app/utils/rateLimit.ts
 * checkRateLimit is DISABLED on this site (always returns allowed), so
 * this route enforces its own limit like the boardgame iPhone hook does.
 * Best-effort only: a serverless cold start resets the counters.
 */
const hitsByIp = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
    const now = Date.now();
    const hits = (hitsByIp.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
    if (hits.length >= RATE_LIMIT) return true;
    hits.push(now);
    hitsByIp.set(ip, hits);
    return false;
}

/** Supabase implementation of the store, mirroring the SePay webhook. */
const store: IphoneStore = {
    async claimEvent(eventId) {
        const { error: claimError } = await supabase
            .from('sepay_webhook_events')
            .insert({ event_id: eventId, status: 'processing' });
        if (claimError?.code === '23505') {
            const { data: prior } = await supabase
                .from('sepay_webhook_events')
                .select('status')
                .eq('event_id', eventId)
                .maybeSingle();
            if (prior?.status === 'processed') return 'processed';
            return 'processing';
        }
        if (claimError) throw claimError;
        return 'claimed';
    },
    async releaseEvent(eventId) {
        await supabase.from('sepay_webhook_events').delete().eq('event_id', eventId).eq('status', 'processing');
    },
    async markEventProcessed(eventId) {
        const { error } = await supabase.from('sepay_webhook_events')
            .update({ status: 'processed', processed_at: new Date().toISOString() })
            .eq('event_id', eventId);
        if (error) throw error;
    },
    async findPendingByCode(code) {
        const { data } = await supabase.from('transactions')
            .select('id, user_id, created_at, metadata, amount')
            .eq('status', 'pending')
            .ilike('description', `%${code}%`)
            .maybeSingle();
        return (data as { id: string; user_id: string | null; created_at: string; metadata: Record<string, unknown> | null; amount: number | string } | null) ?? null;
    },
    async completeTransaction(id, status, transactionId, metadata) {
        // Real status UPDATE guarded on pending (never insert-with-success):
        // this is what fires the wallet-credit trigger and lets
        // /api/check-transaction lazily issue the key on the next check.
        const { data, error } = await supabase.from('transactions').update({
            status,
            transaction_id: transactionId,
            metadata,
        }).eq('id', id).eq('status', 'pending').select('id').maybeSingle();
        if (error) throw error;
        return !!data;
    },
    async insertIgnored({ amount, description, transactionId, orderCode }) {
        const { error } = await supabase.from('transactions').insert({
            user_id: null,
            amount,
            description,
            status: 'ignored_code_not_found',
            transaction_id: transactionId,
            rewarded: false,
            metadata: { source: 'iphone', original_desc: description, ...(orderCode ? { order_code: orderCode } : {}) },
        });
        if (error) throw error;
    },
};

/** Discord notification for an auto-completed payment. Best-effort: a
 *  failure here must never fail the webhook itself. Đơn mua acc game gửi
 *  thông báo riêng (mã đơn, loại acc, mã giao dịch) thay cho mẫu chung.
 *  Đơn đến muộn (late_payment) CẦN ADMIN KIỂM TRA nên tag admin + embed
 *  vàng gold sang trọng; đơn hoàn tất đúng hạn chỉ ghi log (không tag). */
async function notifyAutoCompleted(notice: AutoCompletedNotice): Promise<void> {
    // Báo cho chủ giao dịch qua Telegram/Discord (theo cấu hình hồ sơ của
    // họ). Chạy độc lập với webhook Discord báo admin, không bao giờ throw.
    const amountText = `${Number(notice.amount).toLocaleString("vi-VN")}₫`;
    await notifyUser(
        notice.userId,
        notice.status === 'late_payment'
            ? `⚠️ Đơn ${notice.orderCode} của bạn đã nhận tiền muộn (${amountText}) và đang chờ admin kiểm tra.`
            : notice.metadata?.type === 'game_account_offer_purchase'
                ? `✅ Thanh toán thành công: đơn mua acc ${notice.orderCode} — ${amountText}. Acc sẽ được giao ở trang Đã mua.`
                : `✅ Thanh toán thành công: đơn ${notice.orderCode} — ${amountText}. Cảm ơn bạn đã mua hàng tại GumballZ Hub!`,
        "orders",
    );
    const discordWebhookUrl = process.env.DISCORD_PAYMENT_REVIEW_WEBHOOK_URL;
    if (!discordWebhookUrl) return;
    try {
        if (notice.status === 'late_payment') {
            const response = await fetch(discordWebhookUrlWithComponents(discordWebhookUrl), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(buildDiscordPaymentReviewPayload({
                    userId: notice.userId,
                    amount: notice.amount,
                    orderCode: notice.orderCode,
                    transactionId: notice.transactionId,
                    status: 'late',
                    timestamp: new Date().toISOString(),
                })),
                signal: AbortSignal.timeout(5000),
            });
            if (!response.ok) console.error('iPhone webhook Discord notification failed:', response.status);
            return;
        }
        if (notice.metadata?.type === 'game_account_offer_purchase') {
            await notifyGameAccountPurchase({
                userId: notice.userId,
                amount: notice.amount,
                orderCode: notice.orderCode,
                transactionId: notice.transactionId,
                offerTitle: typeof notice.metadata?.offer_title === 'string' ? notice.metadata.offer_title : 'Tài khoản game',
                offerType: typeof notice.metadata?.offer_type === 'string' ? notice.metadata.offer_type : 'individual',
                quantity: typeof notice.metadata?.quantity === 'number' ? notice.metadata.quantity : 1,
                packCode: typeof notice.metadata?.pack_code === 'string' ? notice.metadata.pack_code : null,
                paidVia: 'Chuyển khoản',
                fulfillment: notice.metadata?.fulfillment === 'manual' ? 'manual' : 'auto',
                timestamp: new Date().toISOString(),
            });
            return;
        }
        const response = await fetch(discordWebhookUrlWithComponents(discordWebhookUrl), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(buildDiscordPaymentReviewPayload({
                userId: notice.userId,
                amount: notice.amount,
                orderCode: notice.orderCode,
                transactionId: notice.transactionId,
                status: 'approved',
                autoCompleted: true,
                timestamp: new Date().toISOString(),
            })),
            signal: AbortSignal.timeout(5000),
        });
        if (!response.ok) console.error('iPhone webhook Discord notification failed:', response.status);
    } catch (error) {
        console.error('iPhone webhook Discord notification failed:', error);
    }
}

export async function POST(request: Request) {
    const hookKey = process.env.IPHONE_HOOK_KEY;
    if (!hookKey) {
        return NextResponse.json({ error: 'iPhone webhook is not configured' }, { status: 503 });
    }
    if (!constantTimeEqual(request.headers.get('x-hook-key') || '', hookKey)) {
        return NextResponse.json({ error: 'Unauthorized webhook' }, { status: 401 });
    }

    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (rateLimited(ip)) {
        return NextResponse.json({ error: 'Too many requests. Try again shortly.' }, { status: 429, headers: { 'Retry-After': '3600' } });
    }

    const rawBody = await request.text();
    if (rawBody.length > MAX_BODY_BYTES) {
        return NextResponse.json({ error: 'Body too large' }, { status: 413 });
    }
    let body: Record<string, unknown>;
    try {
        body = JSON.parse(rawBody);
    } catch {
        return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }
    const content = typeof body?.content === 'string' ? body.content : '';
    if (!content.trim()) {
        return NextResponse.json({ error: 'Missing notification content' }, { status: 400 });
    }

    try {
        const result = await processIphoneNotification(store, content, notifyAutoCompleted);
        if (result.outcome === 'busy') {
            return NextResponse.json({ error: 'Event is being processed; retry later' }, { status: 503 });
        }
        return success();
    } catch (error) {
        console.error('iPhone webhook processing failed:', error);
        return NextResponse.json({ error: 'Internal Error' }, { status: 500 });
    }
}
