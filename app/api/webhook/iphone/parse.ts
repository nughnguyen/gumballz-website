import { createHash } from 'node:crypto';

/**
 * Parsers for the iPhone Shortcuts bank-notification webhook.
 *
 * The iPhone posts the raw text of a bank balance notification, e.g. from
 * MB Bank. Two things are extracted from it: the transfer amount and the
 * order code the buyer put in the transfer content (the same code shown in
 * the QR the buyer scanned on the web).
 *
 * NOTE — MB Bank's exact notification wording is UNVERIFIED: these patterns
 * are the tolerant ones from the boardgame iPhone hook (patch -196,
 * parseBankNotif). They must be tuned against one real notification sample
 * from the user's phone before the first real transfer is trusted blindly.
 */

/** Same order-code pattern as the SePay webhook (app/api/webhook/sepay/route.ts). */
export const ORDER_CODE_RE =
  /\b((?:GUMZ\d{17,20}|GZ[A-Z0-9]{4,10}|MC[A-Z0-9]{4,10}|KEY[A-Z0-9]{4,20}|TOOL[A-Z0-9]{4,20}))\b/i;

/** Same amount bounds as the boardgame hook: 1.000đ – 50.000.000đ. */
export const MIN_NOTIF_AMOUNT = 1000;
export const MAX_NOTIF_AMOUNT = 50_000_000;

const AMOUNT_PATTERNS: RegExp[] = [
  // NOTE: no ASCII \b after đ/VNĐ — đ is not a \w char, so "50.000đ" at the
  // end of a string (or before a space) never matches "...đ\b". Use a
  // Unicode-aware lookahead instead: the marker must not be followed by a
  // letter or digit. (The boardgame parseBankNotif still has the \b form.)
  /\+\s*([\d.,]+)\s*(?:VND|VNĐ|đ)(?![\p{L}\p{N}])/iu,
  /(?:VND|VNĐ)\s*([\d.,]+)/i,
  /([\d.,]+)\s*(?:VND|VNĐ|đ)(?![\p{L}\p{N}])/iu,
];

export function extractAmount(text: string): number | null {
  const t = String(text || '');
  for (const re of AMOUNT_PATTERNS) {
    const m = t.match(re);
    if (!m) continue;
    const amt = Math.floor(Number(String(m[1]).replace(/[.,]/g, '')) || 0);
    if (amt >= MIN_NOTIF_AMOUNT && amt <= MAX_NOTIF_AMOUNT) return amt;
  }
  return null;
}

export function extractOrderCode(text: string): string | null {
  return String(text || '').match(ORDER_CODE_RE)?.[1]?.toUpperCase() ?? null;
}

export function parseBankNotification(text: string): { amount: number | null; code: string | null } {
  return { amount: extractAmount(text), code: extractOrderCode(text) };
}

/**
 * Stable dedupe id for one notification. The raw content is normalised
 * (trim + collapse whitespace) so a re-sent copy of the same notification
 * maps to the same id. This is a sha256 HEX string — NOT digits — so it
 * must never go through the SePay route's all-digits event-id validation.
 */
export function eventIdFor(content: string): string {
  const normalised = String(content || '').trim().replace(/\s+/g, ' ');
  return createHash('sha256').update(normalised, 'utf8').digest('hex');
}
