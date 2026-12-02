/**
 * Đóng dấu mã đơn vào file ZIP (Việc 2): chèn thêm 1 file text
 * GUMBALLZ-LICENSE.txt ghi mã đơn + email + ngày mua.
 *
 * Tự viết bằng Buffer, không thêm dependency. Cách làm: ghi thêm 1 entry
 * dạng STORED (không nén) vào cuối file ZIP rồi viết lại Central Directory
 * + End Of Central Directory. Các entry cũ được giữ nguyên vẹn (chỉ copy
 * Central Directory cũ sang), offset của chúng không đổi.
 *
 * Trả về Buffer mới khi chèn được, null khi không chèn được (không phải ZIP,
 * ZIP64, nhiều đĩa, file hỏng) — lúc đó caller vẫn trả file gốc với tên file
 * đã đóng dấu mã đơn.
 */

export const LICENSE_FILENAME = "GUMBALLZ-LICENSE.txt";

const CRC_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(data: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

export function isZipBuffer(buf: Buffer): boolean {
  return buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04;
}

function dosDateTime(date: Date): { time: number; date: number } {
  const time = ((date.getHours() & 0x1f) << 11) | ((date.getMinutes() & 0x3f) << 5) | ((Math.floor(date.getSeconds() / 2)) & 0x1f);
  const dosDate = (((date.getFullYear() - 1980) & 0x7f) << 9) | (((date.getMonth() + 1) & 0xf) << 5) | (date.getDate() & 0x1f);
  return { time, date: dosDate };
}

/** Nội dung file giấy phép (ASCII, không dấu để mọi trình đọc ZIP đều hiển thị đúng). */
export function buildLicenseText(opts: { productTitle: string; orderCode: string; buyerEmail: string | null; purchasedAt: string | null }): string {
  const lines = [
    "GUMBALLZ HUB - GIAY PHEP SU DUNG",
    "--------------------------------",
    `San pham: ${opts.productTitle}`,
    `Ma don: ${opts.orderCode}`,
    `Email mua hang: ${opts.buyerEmail || "khong co"}`,
    `Ngay mua: ${opts.purchasedAt || "khong ro"}`,
    "",
    "Luu y: File nay duoc cap rieng cho don hang tren.",
    "Vui long khong chia se lai cho nguoi khac.",
    "Neu file nay xuat hien o noi khac, ma don tren dung de xac dinh nguoi mua goc.",
    "",
  ];
  return lines.join("\r\n");
}

/**
 * Chèn 1 file text (STORED) vào ZIP. Trả về Buffer mới, hoặc null nếu ZIP
 * không hỗ trợ chèn (ZIP64, nhiều đĩa, hỏng).
 */
export function appendTextFileToZip(zip: Buffer, entryName: string, content: string): Buffer | null {
  // Tìm End Of Central Directory (quét tối đa 64KB cuối file vì có thể có comment).
  const scanStart = Math.max(0, zip.length - 65557);
  let eocd = -1;
  for (let i = zip.length - 22; i >= scanStart; i--) {
    if (zip[i] === 0x50 && zip[i + 1] === 0x4b && zip[i + 2] === 0x05 && zip[i + 3] === 0x06) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return null;
  // ZIP64 locator ngay trước EOCD -> không hỗ trợ.
  if (eocd >= 20 && zip[eocd - 20] === 0x50 && zip[eocd - 19] === 0x4b && zip[eocd - 18] === 0x06 && zip[eocd - 17] === 0x07) return null;

  const diskNumber = zip.readUInt16LE(eocd + 4);
  const cdDisk = zip.readUInt16LE(eocd + 6);
  const entriesThisDisk = zip.readUInt16LE(eocd + 8);
  const totalEntries = zip.readUInt16LE(eocd + 10);
  const cdSize = zip.readUInt32LE(eocd + 12);
  const cdOffset = zip.readUInt32LE(eocd + 16);
  if (diskNumber !== 0 || cdDisk !== 0 || entriesThisDisk !== totalEntries) return null;
  if (cdOffset + cdSize > zip.length || cdOffset < 0) return null;

  const data = Buffer.from(content, "utf8");
  const name = Buffer.from(entryName, "utf8");
  const { time, date } = dosDateTime(new Date());
  const crc = crc32(data);

  // Local file header (30 bytes) + tên + dữ liệu, ghi tại vị trí Central Directory cũ.
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0); // PK\x03\x04
  local.writeUInt16LE(20, 4); // version needed
  local.writeUInt16LE(0x0800, 6); // flags: UTF-8
  local.writeUInt16LE(0, 8); // method: STORED
  local.writeUInt16LE(time, 10);
  local.writeUInt16LE(date, 12);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(data.length, 18); // compressed size
  local.writeUInt32LE(data.length, 22); // uncompressed size
  local.writeUInt16LE(name.length, 26);
  local.writeUInt16LE(0, 28); // extra length

  // Central directory header cho entry mới (46 bytes).
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0); // PK\x01\x02
  central.writeUInt16LE(20, 4); // version made by
  central.writeUInt16LE(20, 6); // version needed
  central.writeUInt16LE(0x0800, 8); // flags: UTF-8
  central.writeUInt16LE(0, 10); // method: STORED
  central.writeUInt16LE(time, 12);
  central.writeUInt16LE(date, 14);
  central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(data.length, 20);
  central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(name.length, 28);
  central.writeUInt16LE(0, 30); // extra length
  central.writeUInt16LE(0, 32); // comment length
  central.writeUInt16LE(0, 34); // disk start
  central.writeUInt16LE(0, 36); // internal attrs
  central.writeUInt32LE(0, 38); // external attrs
  central.writeUInt32LE(cdOffset, 42); // local header offset = vị trí ghi entry mới

  const oldCentral = zip.subarray(cdOffset, cdOffset + cdSize);
  const newCentralSize = cdSize + central.length + name.length;
  const newCdOffset = cdOffset + local.length + name.length + data.length;

  const eocdBuf = Buffer.alloc(22);
  eocdBuf.writeUInt32LE(0x06054b50, 0); // PK\x05\x06
  eocdBuf.writeUInt16LE(0, 4); // disk
  eocdBuf.writeUInt16LE(0, 6); // cd disk
  eocdBuf.writeUInt16LE(totalEntries + 1, 8);
  eocdBuf.writeUInt16LE(totalEntries + 1, 10);
  eocdBuf.writeUInt32LE(newCentralSize, 12);
  eocdBuf.writeUInt32LE(newCdOffset, 16);
  eocdBuf.writeUInt16LE(0, 20); // comment length

  return Buffer.concat([
    zip.subarray(0, cdOffset),
    local,
    name,
    data,
    oldCentral,
    central,
    name,
    eocdBuf,
  ]);
}
