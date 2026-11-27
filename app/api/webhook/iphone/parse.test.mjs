// Run from the repo root:
//   node --import ./app/api/webhook/iphone/register-hooks.mjs --test app/api/webhook/iphone/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractAmount,
  extractOrderCode,
  parseBankNotification,
  eventIdFor,
} from './parse.ts';

// --- amount ---

test('amount: +100.000 VND (dot separators)', () => {
  assert.equal(extractAmount('TK 0388205003 +100.000 VND. SD 1.234.567 VND. ND: GZAB12CD34EF'), 100000);
});

test('amount: VND prefix, no separators', () => {
  assert.equal(extractAmount('VND 250000 da chuyen den TK'), 250000);
});

test('amount: trailing đ with comma separators', () => {
  assert.equal(extractAmount('Ban da nhan +2,500,000đ tu NGUYEN VAN A'), 2500000);
});

test('amount: VNĐ with dot separators', () => {
  assert.equal(extractAmount('So tien: 1.500.000 VNĐ'), 1500000);
});

test('amount: 1.000đ lower bound is accepted', () => {
  assert.equal(extractAmount('+1.000đ'), 1000);
});

test('amount: below 1.000đ is rejected', () => {
  assert.equal(extractAmount('+999đ'), null);
});

test('amount: above 50.000.000đ is rejected', () => {
  assert.equal(extractAmount('+100.000.000đ'), null);
});

test('amount: truncated text with no currency marker is rejected', () => {
  assert.equal(extractAmount('TK 0388... +50.0'), null);
});

test('amount: no amount at all', () => {
  assert.equal(extractAmount('ND: GZAB12CD34EF cam on ban'), null);
});

// --- order code ---

test('code: wallet top-up GZ + 10 chars', () => {
  assert.equal(extractOrderCode('ND: GZAB12CD34EF cam on'), 'GZAB12CD34EF');
});

test('code: GUMZ + Discord id', () => {
  assert.equal(extractOrderCode('GUMZ12345678901234567'), 'GUMZ12345678901234567');
});

test('code: KEY order', () => {
  assert.equal(extractOrderCode('Thanh toan KEYMOD2026'), 'KEYMOD2026');
});

test('code: TOOL order', () => {
  assert.equal(extractOrderCode('TOOLABC123'), 'TOOLABC123');
});

test('code: MC order', () => {
  assert.equal(extractOrderCode('MC998877'), 'MC998877');
});

test('code: lowercase code is uppercased', () => {
  assert.equal(extractOrderCode('nd: gzab12cd34ef'), 'GZAB12CD34EF');
});

test('code: no code in plain text', () => {
  assert.equal(extractOrderCode('Cam on ban da chuyen khoan'), null);
});

test('code: short GZ fragment is not a code', () => {
  assert.equal(extractOrderCode('GZ12'), null);
});

// --- combined parse ---

test('parse: full MB-style notification', () => {
  assert.deepEqual(
    parseBankNotification('MB Bank: TK 0388205003 +100.000 VND luc 09:12. ND: GZAB12CD34EF. SD: 5.000.000 VND.'),
    { amount: 100000, code: 'GZAB12CD34EF' },
  );
});

test('parse: amount but no code', () => {
  assert.deepEqual(parseBankNotification('+50.000đ tu NGUYEN VAN A'), { amount: 50000, code: null });
});

// --- dedupe id ---

test('eventIdFor: same content with different whitespace gives the same id', () => {
  assert.equal(eventIdFor('  +100.000đ  ND: GZAB12CD34EF '), eventIdFor('+100.000đ ND: GZAB12CD34EF'));
});

test('eventIdFor: different content gives a different id', () => {
  assert.notEqual(eventIdFor('+100.000đ ND: GZAB12CD34EF'), eventIdFor('+200.000đ ND: GZAB12CD34EF'));
});

test('eventIdFor: hex sha256 (64 chars, not digits-only)', () => {
  const id = eventIdFor('test');
  assert.match(id, /^[0-9a-f]{64}$/);
  assert.ok(!/^\d+$/.test(id));
});
