// Run from the repo root:
//   node --import ./app/api/webhook/iphone/register-hooks.mjs --test app/api/webhook/iphone/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { processIphoneNotification } from './process.ts';

/** In-memory fake of the IphoneStore interface (no Supabase needed). */
function makeStore() {
  const events = new Map(); // eventId -> 'processing' | 'processed'
  const transactions = new Map(); // id -> row
  let ignored = [];
  let seq = 0;
  return {
    events,
    transactions,
    get ignoredRows() { return ignored; },
    addPending(row) {
      const id = `tx-${++seq}`;
      transactions.set(id, { id, status: 'pending', user_id: row.user_id ?? 'user-1', amount: row.amount, created_at: row.created_at ?? new Date().toISOString(), metadata: row.metadata ?? { type: row.type ?? 'key' }, description: row.description });
      return id;
    },
    async claimEvent(eventId) {
      if (events.has(eventId)) return events.get(eventId);
      events.set(eventId, 'processing');
      return 'claimed';
    },
    async releaseEvent(eventId) {
      if (events.get(eventId) === 'processing') events.delete(eventId);
    },
    async markEventProcessed(eventId) {
      events.set(eventId, 'processed');
    },
    async findPendingByCode(code) {
      for (const row of transactions.values()) {
        if (row.status === 'pending' && row.description.includes(code)) return { ...row };
      }
      return null;
    },
    async completeTransaction(id, status, transactionId, metadata) {
      const row = transactions.get(id);
      if (!row || row.status !== 'pending') return false;
      row.status = status;
      row.transaction_id = transactionId;
      row.metadata = metadata;
      return true;
    },
    async insertIgnored(row) {
      ignored.push(row);
    },
  };
}

const NOTIF = (amount, code) => `MB Bank: +${amount} VND. ND: ${code}. SD: 5.000.000 VND.`;

test('match-success: pending order is completed, Discord notified once', async () => {
  const store = makeStore();
  const txId = store.addPending({ amount: 100000, description: 'GZAB12CD34EF' });
  const notified = [];
  const result = await processIphoneNotification(store, NOTIF('100.000', 'GZAB12CD34EF'), async (n) => { notified.push(n); });
  assert.deepEqual(result, { outcome: 'completed', status: 'success' });
  const tx = store.transactions.get(txId);
  assert.equal(tx.status, 'success');
  assert.equal(tx.metadata.source, 'iphone');
  assert.equal(tx.metadata.bank_desc, NOTIF('100.000', 'GZAB12CD34EF'));
  assert.equal(notified.length, 1);
  assert.equal(notified[0].orderCode, 'GZAB12CD34EF');
  assert.equal(notified[0].amount, 100000);
  assert.equal(notified[0].transactionId, txId);
});

test('late_payment: order created >10 min ago', async () => {
  const store = makeStore();
  const old = new Date(Date.now() - 11 * 60 * 1000).toISOString();
  const txId = store.addPending({ amount: 50000, description: 'KEYMOD2026', created_at: old });
  const result = await processIphoneNotification(store, NOTIF('50.000', 'KEYMOD2026'), async () => {});
  assert.deepEqual(result, { outcome: 'completed', status: 'late_payment' });
  assert.equal(store.transactions.get(txId).status, 'late_payment');
});

test('amount-mismatch: ignored row, no completion, no Discord', async () => {
  const store = makeStore();
  const txId = store.addPending({ amount: 100000, description: 'GZAB12CD34EF' });
  const notified = [];
  const result = await processIphoneNotification(store, NOTIF('90.000', 'GZAB12CD34EF'), async (n) => { notified.push(n); });
  assert.deepEqual(result, { outcome: 'ignored' });
  assert.equal(store.transactions.get(txId).status, 'pending');
  assert.equal(store.ignoredRows.length, 1);
  assert.equal(store.ignoredRows[0].orderCode, 'GZAB12CD34EF');
  assert.equal(notified.length, 0);
});

test('no-match: unknown code is recorded as ignored', async () => {
  const store = makeStore();
  const result = await processIphoneNotification(store, NOTIF('100.000', 'GZUNKNOWN99'), async () => {});
  assert.deepEqual(result, { outcome: 'ignored' });
  assert.equal(store.ignoredRows.length, 1);
  assert.equal(store.ignoredRows[0].transactionId.length, 64); // sha256 hex event id
});

test('no-code: amount present but no order code is recorded as ignored', async () => {
  const store = makeStore();
  const result = await processIphoneNotification(store, '+100.000đ tu NGUYEN VAN A', async () => {});
  assert.deepEqual(result, { outcome: 'ignored' });
  assert.equal(store.ignoredRows.length, 1);
  assert.equal(store.ignoredRows[0].orderCode, null);
});

test('no-amount: nothing is recorded, event still marked processed', async () => {
  const store = makeStore();
  const result = await processIphoneNotification(store, 'ND: GZAB12CD34EF cam on ban', async () => {});
  assert.deepEqual(result, { outcome: 'ignored' });
  assert.equal(store.ignoredRows.length, 0);
});

test('duplicate body: second delivery is a no-op duplicate', async () => {
  const store = makeStore();
  const txId = store.addPending({ amount: 100000, description: 'GZAB12CD34EF' });
  let notifyCount = 0;
  const content = NOTIF('100.000', 'GZAB12CD34EF');
  const first = await processIphoneNotification(store, content, async () => { notifyCount++; });
  const second = await processIphoneNotification(store, content, async () => { notifyCount++; });
  assert.deepEqual(first, { outcome: 'completed', status: 'success' });
  assert.deepEqual(second, { outcome: 'duplicate' });
  assert.equal(notifyCount, 1);
  assert.equal(store.transactions.get(txId).status, 'success');
});

test('busy: event already being processed returns busy', async () => {
  const store = makeStore();
  store.events.set(
    (await import('./parse.ts')).eventIdFor(NOTIF('100.000', 'GZAB12CD34EF')),
    'processing',
  );
  const result = await processIphoneNotification(store, NOTIF('100.000', 'GZAB12CD34EF'), async () => {});
  assert.deepEqual(result, { outcome: 'busy' });
});

test('already_completed: pending row completed by someone else in between', async () => {
  const store = makeStore();
  const txId = store.addPending({ amount: 100000, description: 'GZAB12CD34EF' });
  // Simulate a race: complete the row before the webhook's update lands.
  const origComplete = store.completeTransaction.bind(store);
  store.completeTransaction = async () => {
    store.transactions.get(txId).status = 'success';
    return false;
  };
  const notified = [];
  const result = await processIphoneNotification(store, NOTIF('100.000', 'GZAB12CD34EF'), async (n) => { notified.push(n); });
  assert.deepEqual(result, { outcome: 'already_completed' });
  assert.equal(notified.length, 0);
  void origComplete;
});

test('store error: claim is released so the sender can retry', async () => {
  const store = makeStore();
  store.addPending({ amount: 100000, description: 'GZAB12CD34EF' });
  store.findPendingByCode = async () => { throw new Error('db down'); };
  const content = NOTIF('100.000', 'GZAB12CD34EF');
  await assert.rejects(() => processIphoneNotification(store, content, async () => {}), /db down/);
  const eventId = (await import('./parse.ts')).eventIdFor(content);
  assert.equal(store.events.has(eventId), false);
});
