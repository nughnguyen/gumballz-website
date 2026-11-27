/**
 * Extract the full transfer content from a PayOS VietQR EMV payload.
 *
 * PayOS returns a VietQR (EMVCo) QR string in `qrCode`. Its additional-data
 * field (62), subfield 01 holds the transfer content the buyer must type —
 * and PayOS prepends its own matching reference to the site's order code,
 * e.g. site content `GZ7679B735F4` becomes `CS88RAYXYO6 GZ7679B735F4` in
 * the QR. The payment page must show that full string while the PayOS
 * link is active, or the buyer sees a different content than PayOS shows.
 *
 * TLV walk: top-level fields are ID(2) + LEN(2 decimal digits) + VALUE.
 * Field 62's value is itself a TLV sequence; subfield 01 is the content.
 * Returns null for anything that is not a well-formed payload with a
 * non-empty subfield 01 — callers fall back to the plain site content.
 */
export function extractPayosQrContent(qrCode: string | null | undefined): string | null {
  if (typeof qrCode !== "string" || qrCode.length < 8) return null;

  // Read one TLV element starting at `offset` inside `text`.
  // Returns { id, value, next } or null when the element is malformed.
  function readTlv(text: string, offset: number): { id: string; value: string; next: number } | null {
    if (offset + 4 > text.length) return null;
    const id = text.slice(offset, offset + 2);
    const lenText = text.slice(offset + 2, offset + 4);
    if (!/^\d{2}$/.test(lenText)) return null;
    const len = parseInt(lenText, 10);
    const end = offset + 4 + len;
    if (end > text.length) return null;
    return { id, value: text.slice(offset + 4, end), next: end };
  }

  let offset = 0;
  while (offset < qrCode.length) {
    const field = readTlv(qrCode, offset);
    if (!field) return null;
    if (field.id === "62") {
      let subOffset = 0;
      while (subOffset < field.value.length) {
        const sub = readTlv(field.value, subOffset);
        if (!sub) return null;
        if (sub.id === "01") return sub.value.length > 0 ? sub.value : null;
        subOffset = sub.next;
      }
      return null;
    }
    offset = field.next;
  }
  return null;
}
