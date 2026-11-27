// Run from the repo root:
//   node --test app/utils/payosQrContent.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { extractPayosQrContent } from "./payosQrContent.ts";

// Tiny TLV builder so the fixtures always have correct lengths.
function tlv(id, value) {
  return `${id}${String(value.length).padStart(2, "0")}${value}`;
}

function payosPayload(field62) {
  const merchantAccount = tlv("00", "A000000727") + tlv("01", "00069704220011CAS0388205003");
  const fields =
    tlv("00", "01") +
    tlv("01", "12") +
    tlv("38", merchantAccount) +
    tlv("52", "0000") +
    tlv("53", "704") +
    tlv("54", "50000") +
    tlv("58", "VN") +
    tlv("59", "GUMBALLZ") +
    tlv("60", "HA NOI") +
    (field62 === null ? "" : tlv("62", field62)) +
    tlv("63", "ABCD");
  return fields;
}

const FULL_CONTENT = "CS88RAYXYO6 GZ7679B735F4";

test("extracts the full PayOS content (CS prefix + site code) from field 62 subfield 01", () => {
  const qr = payosPayload(tlv("01", FULL_CONTENT));
  assert.equal(extractPayosQrContent(qr), FULL_CONTENT);
});

test("finds subfield 01 even when it is not the first subfield of 62", () => {
  const field62 = tlv("08", "MUC DICH KHAC") + tlv("01", FULL_CONTENT);
  assert.equal(extractPayosQrContent(payosPayload(field62)), FULL_CONTENT);
});

test("returns the plain site content when PayOS did not add a prefix", () => {
  const qr = payosPayload(tlv("01", "GZ7679B735F4"));
  assert.equal(extractPayosQrContent(qr), "GZ7679B735F4");
});

test("returns null when field 62 is absent", () => {
  assert.equal(extractPayosQrContent(payosPayload(null)), null);
});

test("returns null when field 62 has no subfield 01", () => {
  assert.equal(extractPayosQrContent(payosPayload(tlv("08", "MUC DICH KHAC"))), null);
});

test("returns null when subfield 01 is empty", () => {
  assert.equal(extractPayosQrContent(payosPayload(tlv("01", ""))), null);
});

test("returns null on malformed payloads", () => {
  assert.equal(extractPayosQrContent(""), null);
  assert.equal(extractPayosQrContent(null), null);
  assert.equal(extractPayosQrContent(undefined), null);
  assert.equal(extractPayosQrContent("000201010212"), null); // truncated, no field 62
  assert.equal(extractPayosQrContent("00020101021262XX"), null); // non-numeric length
  assert.equal(extractPayosQrContent("0002010102126299abc"), null); // declared length runs past the end
  assert.equal(extractPayosQrContent("000201010212620801"), null); // field 62 truncated inside subfields
});

test("returns null when a field length runs past the end of the string", () => {
  // Field 62 declares 28 chars but only 5 follow it.
  assert.equal(extractPayosQrContent("0002010102126228" + "0124C"), null);
});
