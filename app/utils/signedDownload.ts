import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Link tải có chữ ký cho sản phẩm tool (Việc 1).
 *
 * Người mua KHÔNG bao giờ thấy link Drive thật. Luồng:
 *  1. Client gọi GET /api/product-download?transactionId=... (đã xác thực,
 *     server kiểm tra đơn thuộc về đúng tài khoản + đã trả tiền).
 *  2. Server trả về link ký: /api/product-download/file?tx=...&exp=...&sig=...
 *     (HMAC-SHA256, hết hạn sau DOWNLOAD_LINK_TTL_SECONDS).
 *  3. Trình duyệt mở link ký đó; route /file kiểm tra chữ ký + hạn rồi mới
 *     tải file từ Drive phía server và trả về cho người mua (kèm dấu mã đơn).
 *
 * Chữ ký chỉ cấp được sau khi qua bước kiểm tra quyền sở hữu ở bước 1, nên
 * tài khoản khác không thể tự tạo link cho đơn không phải của mình. Link bị
 * sửa, hoặc quá hạn 10 phút, đều tải thất bại.
 */

export const DOWNLOAD_LINK_TTL_SECONDS = 600; // 10 phút

function getDownloadSecret(): string {
  return (
    process.env.DOWNLOAD_LINK_SECRET ||
    process.env.SUPABASE_SERVICE_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "gumballz-download-link-dev-secret"
  );
}

function signDownload(txId: string, exp: number): string {
  return createHmac("sha256", getDownloadSecret()).update(`${txId}.${exp}`).digest("hex");
}

/** Tạo link tải có chữ ký, hết hạn sau DOWNLOAD_LINK_TTL_SECONDS. */
export function createSignedDownloadUrl(txId: string, origin: string): string {
  const exp = Math.floor(Date.now() / 1000) + DOWNLOAD_LINK_TTL_SECONDS;
  const sig = signDownload(txId, exp);
  return `${origin}/api/product-download/file?tx=${encodeURIComponent(txId)}&exp=${exp}&sig=${sig}`;
}

export type SignedDownloadCheck = { ok: true } | { ok: false; reason: "missing" | "expired" | "bad-signature" };

/** Kiểm tra link ký: đúng chữ ký HMAC + chưa hết hạn. */
export function verifySignedDownload(txId: string, exp: number, sig: string): SignedDownloadCheck {
  if (!txId || !Number.isFinite(exp) || !sig) return { ok: false, reason: "missing" };
  if (exp <= Math.floor(Date.now() / 1000)) return { ok: false, reason: "expired" };
  const expected = Buffer.from(signDownload(txId, exp), "utf8");
  const actual = Buffer.from(sig, "utf8");
  if (actual.length !== expected.length) return { ok: false, reason: "bad-signature" };
  return timingSafeEqual(actual, expected) ? { ok: true } : { ok: false, reason: "bad-signature" };
}

/** Đổi link Drive dạng xem/chia sẻ thành link tải trực tiếp. Link đã là
 *  dạng tải trực tiếp (uc?export=download, drive.usercontent...) thì giữ nguyên.
 *  Link không phải Drive (CDN khác) cũng giữ nguyên. */
export function toDirectDownloadUrl(rawUrl: string): string {
  try {
    const url = new URL(rawUrl);
    const fileMatch = url.pathname.match(/^\/file\/d\/([^/]+)/);
    if (fileMatch) return `https://drive.google.com/uc?export=download&id=${fileMatch[1]}`;
    const id = url.searchParams.get("id");
    if (id && (url.hostname === "drive.google.com" || url.hostname === "drive.usercontent.google.com")) {
      return `https://drive.google.com/uc?export=download&id=${id}`;
    }
    return rawUrl;
  } catch {
    return rawUrl;
  }
}

function setCookiesOf(res: Response): string[] {
  const headers = res.headers as Headers & { getSetCookie?: () => string[] };
  if (typeof headers.getSetCookie === "function") return headers.getSetCookie();
  const single = res.headers.get("set-cookie");
  return single ? [single] : [];
}

/**
 * Tải file từ Drive phía server. Drive với file lớn (>~100MB) trả về trang
 * xác nhận quét virus thay vì file — hàm này tự lấy token confirm rồi tải lại.
 * Ném lỗi khi Drive vẫn trả HTML sau 2 lần thử hoặc HTTP không OK.
 */
export async function fetchDriveFile(rawUrl: string): Promise<Response> {
  const direct = toDirectDownloadUrl(rawUrl);
  const headers: Record<string, string> = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
  };
  let res = await fetch(direct, { headers, redirect: "follow", signal: AbortSignal.timeout(120000) });
  const contentType = res.headers.get("content-type") || "";
  if (res.ok && contentType.includes("text/html")) {
    // Trang xác nhận quét virus của Drive: lấy token confirm rồi tải lại.
    const html = await res.text();
    const confirm = html.match(/confirm=([0-9A-Za-z_-]+)/)?.[1];
    const id = new URL(direct).searchParams.get("id");
    if (!confirm || !id) throw new Error("DRIVE_INTERSTITIAL");
    const cookies = setCookiesOf(res)
      .map((c) => c.split(";")[0].trim())
      .filter(Boolean)
      .join("; ");
    const retryHeaders: Record<string, string> = { ...headers };
    if (cookies) retryHeaders.Cookie = cookies;
    res = await fetch(`https://drive.google.com/uc?export=download&confirm=${confirm}&id=${id}`, {
      headers: retryHeaders,
      redirect: "follow",
      signal: AbortSignal.timeout(120000),
    });
    const retryType = res.headers.get("content-type") || "";
    if (res.ok && retryType.includes("text/html")) throw new Error("DRIVE_INTERSTITIAL");
  }
  if (!res.ok || !res.body) throw new Error(`DRIVE_FETCH_FAILED_${res.status}`);
  return res;
}

/** Tên file tải về: chèn mã đơn vào trước phần mở rộng, vd
 *  "Tool.zip" + "GZ1234567890" -> "Tool-GZ1234567890.zip". */
export function watermarkedFilename(filename: string, orderCode: string): string {
  const clean = filename
    .replace(/["/\\:*?<>|\u0000-\u001f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const base = clean || "san-pham";
  const code = orderCode.replace(/[^A-Za-z0-9-]/g, "") || "don-hang";
  const dot = base.lastIndexOf(".");
  const name = dot > 0 ? base.slice(0, dot) : base;
  const ext = dot > 0 ? base.slice(dot) : "";
  const stamped = `${name}-${code}${ext}`;
  return stamped.length > 150 ? `${stamped.slice(0, 140)}${ext}` : stamped;
}

/** Lấy tên file gốc từ header Content-Disposition của Drive (nếu có). */
export function filenameFromResponse(res: Response): string | null {
  const disposition = res.headers.get("content-disposition") || "";
  const utf8 = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  if (utf8) {
    try {
      return decodeURIComponent(utf8);
    } catch {
      return utf8;
    }
  }
  const quoted = disposition.match(/filename="([^"]+)"/)?.[1] || disposition.match(/filename=([^;]+)/)?.[1];
  return quoted ? quoted.trim() : null;
}

const EXT_BY_TYPE: Record<string, string> = {
  "application/zip": ".zip",
  "application/x-zip-compressed": ".zip",
  "application/x-msdownload": ".exe",
  "application/octet-stream": ".bin",
  "application/pdf": ".pdf",
  "application/x-rar-compressed": ".rar",
  "application/x-7z-compressed": ".7z",
};

/** Tên file dự phòng khi Drive không trả tên: slug sản phẩm + đuôi theo loại file. */
export function fallbackFilename(slug: string, contentType: string | null): string {
  const safe = (slug || "san-pham").replace(/[^A-Za-z0-9-]/g, "") || "san-pham";
  const ext = (contentType || "").split(";")[0].trim().toLowerCase();
  return safe + (EXT_BY_TYPE[ext] || "");
}

/** Header Content-Disposition an toàn (ASCII + RFC 5987 cho tên có dấu). */
export function contentDisposition(filename: string): string {
  const ascii = filename.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}
