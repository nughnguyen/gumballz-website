import { eventIdFor, parseBankNotification } from './parse';

export type IphoneOutcome =
  | { outcome: 'completed'; status: 'success' | 'late_payment' }
  | { outcome: 'ignored' }
  | { outcome: 'duplicate' }
  | { outcome: 'busy' }
  | { outcome: 'already_completed' };

export type PendingTx = {
  id: string;
  user_id: string | null;
  amount: number | string;
  created_at: string;
  metadata: Record<string, unknown> | null;
};

export type AutoCompletedNotice = {
  userId: string | null;
  amount: number;
  orderCode: string;
  transactionId: string;
  status: 'success' | 'late_payment';
  /** Metadata của đơn (để phân biệt loại đơn, vd mua acc game). */
  metadata?: Record<string, unknown> | null;
};

/**
 * Narrow store interface over Supabase, mirroring the SePay webhook's
 * usage of `sepay_webhook_events` + `transactions`. The route implements
 * this with the real client; tests use an in-memory fake.
 */
export interface IphoneStore {
  /** Insert a 'processing' claim. 'processed' = already handled, 'processing' = in flight. */
  claimEvent(eventId: string): Promise<'claimed' | 'processed' | 'processing'>;
  /** Delete a 'processing' claim so the sender can retry (SePay retry semantics). */
  releaseEvent(eventId: string): Promise<void>;
  markEventProcessed(eventId: string): Promise<void>;
  findPendingByCode(code: string): Promise<PendingTx | null>;
  /**
   * Flip a pending transaction to success/late_payment. Returns false when
   * the row is no longer pending (lost a race) — the caller must not notify
   * in that case.
   */
  completeTransaction(
    id: string,
    status: 'success' | 'late_payment',
    transactionId: string,
    metadata: Record<string, unknown>,
  ): Promise<boolean>;
  insertIgnored(row: {
    amount: number;
    description: string;
    transactionId: string;
    orderCode: string | null;
  }): Promise<void>;
}

const LATE_AFTER_MS = 10 * 60 * 1000;

/**
 * Process one bank notification. The caller (route.ts) owns auth, the body
 * cap and the rate limit; this function owns dedupe + matching + the status
 * UPDATE that completes the payment.
 *
 * The status flip is a real UPDATE guarded on status='pending' (never an
 * insert-with-success), so the Postgres trigger
 * `transactions_credit_wallet_topup` fires for wallet top-ups and the
 * key is lazily issued by /api/check-transaction for key orders — no
 * delivery/credit code is needed here.
 */
export async function processIphoneNotification(
  store: IphoneStore,
  content: string,
  notify: (notice: AutoCompletedNotice) => Promise<void>,
): Promise<IphoneOutcome> {
  const eventId = eventIdFor(content);
  const claim = await store.claimEvent(eventId);
  if (claim === 'processed') return { outcome: 'duplicate' };
  if (claim === 'processing') return { outcome: 'busy' };

  try {
    const { amount, code } = parseBankNotification(content);

    if (!amount) {
      // No usable amount: nothing to match against. Mark processed so a
      // re-send of the same text is a cheap duplicate, like SePay does for
      // zero/invalid amounts.
      await store.markEventProcessed(eventId);
      return { outcome: 'ignored' };
    }

    if (!code) {
      await store.insertIgnored({ amount, description: content, transactionId: eventId, orderCode: null });
      await store.markEventProcessed(eventId);
      return { outcome: 'ignored' };
    }

    const pending = await store.findPendingByCode(code);
    if (pending && Number(pending.amount) === amount) {
      const late = Date.now() - new Date(pending.created_at).getTime() > LATE_AFTER_MS;
      const status = late ? 'late_payment' : 'success';
      const done = await store.completeTransaction(pending.id, status, eventId, {
        ...(pending.metadata ?? {}),
        bank_desc: content,
        source: 'iphone',
      });
      await store.markEventProcessed(eventId);
      if (!done) return { outcome: 'already_completed' };
      await notify({
        userId: pending.user_id,
        amount,
        orderCode: code,
        transactionId: pending.id,
        status,
        metadata: pending.metadata,
      });
      return { outcome: 'completed', status };
    }

    await store.insertIgnored({ amount, description: content, transactionId: eventId, orderCode: code });
    await store.markEventProcessed(eventId);
    return { outcome: 'ignored' };
  } catch (error) {
    // Release the claim so the iPhone Shortcut can retry safely.
    await store.releaseEvent(eventId);
    throw error;
  }
}
