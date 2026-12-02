import { NextResponse } from "next/server";
import { serverSupabase } from "@/app/utils/supabaseServer";
import {
  contentDisposition,
  fallbackFilename,
  fetchDriveFile,
  filenameFromResponse,
  verifySignedDownload,
  watermarkedFilename,
} from "@/app/utils/signedDownload";
import { appendTextFileToZip, buildLicenseText, isZipBuffer, LICENSE_FILENAME } from "@/app/utils/zipLicense";

export const dynamic = "force-dynamic";
// Tải file lớn qua server cần thời gian stream lâu hơn mặc định.
export const maxDuration = 60;

/** File ZIP tới cỡ này thì mới đóng dấu vào nội dung (chèn file giấy phép);
 *  lớn hơn thì chỉ đóng dấu vào tên file để tránh tràn bộ nhớ server. */
const ZIP_WATERMARK_MAX_BYTES = 100 * 1024 * 1024;

/**
 * Trả file sản phẩm theo link ký (Việc 1 + Việc 2).
 *
 * Link ký được cấp ở GET /api/product-download sau khi server đã kiểm tra
 * đơn thuộc về đúng tài khoản + đã trả tiền. Route này chỉ kiểm tra chữ ký
 * HMAC + hạn dùng (10 phút) rồi tải file từ Drive phía server — link Drive
 * thật không bao giờ lộ ra ngoài.
 *
 * Đóng dấu mã đơn (Việc 2):
 *  - File ZIP (<=100MB): chèn thêm GUMBALLZ-LICENSE.txt ghi mã đơn + email
 *    người mua + ngày mua vào trong file ZIP.
 *  - File khác (exe, rar, ...): ghi mã đơn vào tên file tải về,
 *    vd "Tool-GZ1234567890.exe".
 *  Tên file tải về luôn mang mã đơn nên leak ra vẫn truy được đơn gốc.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const txId = params.get("tx") || "";
  const exp = Number(params.get("exp"));
  const sig = params.get("sig") || "";
  const check = verifySignedDownload(txId, exp, sig);
  if (!check.ok) {
    const message =
      check.reason === "expired"
        ? "Liên kết tải đã hết hạn. Hãy bấm tải lại để lấy link mới."
        : "Liên kết tải không hợp lệ.";
    return NextResponse.json({ success: false, error: message }, { status: 403 });
  }

  const { data: tx } = await serverSupabase
    .from("transactions")
    .select("id,user_id,status,metadata,description,created_at")
    .eq("id", txId)
    .maybeSingle();
  if (!tx || tx.status !== "success" || tx.metadata?.type !== "product" || typeof tx.metadata?.product_id !== "string") {
    return NextResponse.json({ success: false, error: "Chưa có quyền tải sản phẩm này." }, { status: 403 });
  }
  const { data: product } = await serverSupabase
    .from("products")
    .select("title,slug,download_url")
    .eq("id", tx.metadata.product_id)
    .maybeSingle();
  if (!product?.download_url) {
    return NextResponse.json({ success: false, error: "Tệp tải hiện không khả dụng." }, { status: 404 });
  }

  const orderCode = typeof tx.description === "string" && tx.description ? tx.description : `don-${tx.id.slice(0, 8)}`;

  let buyerEmail: string | null = null;
  try {
    const { data } = await serverSupabase.auth.admin.getUserById(tx.user_id);
    buyerEmail = data?.user?.email ?? null;
  } catch {
    buyerEmail = null;
  }

  let upstream: Response;
  try {
    upstream = await fetchDriveFile(product.download_url);
  } catch (error) {
    console.error("Signed download: Drive fetch failed:", error);
    return NextResponse.json(
      { success: false, error: "Không tải được file từ Drive. Hãy thử lại sau hoặc liên hệ shop." },
      { status: 502 },
    );
  }

  const upstreamType = upstream.headers.get("content-type");
  const rawName = filenameFromResponse(upstream) || fallbackFilename(product.slug || "", upstreamType);
  const filename = watermarkedFilename(rawName, orderCode);

  const headers: Record<string, string> = {
    "Content-Disposition": contentDisposition(filename),
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (upstreamType) headers["Content-Type"] = upstreamType;

  // ZIP nhỏ: đọc hết vào bộ nhớ, chèn file giấy phép rồi trả về.
  const contentLength = Number(upstream.headers.get("content-length") || "0");
  const looksZip =
    (upstreamType || "").includes("zip") || /\.zip$/i.test(rawName) || /\.zip$/i.test(filename);
  if (looksZip && contentLength > 0 && contentLength <= ZIP_WATERMARK_MAX_BYTES && upstream.body) {
    const buf = Buffer.from(await upstream.arrayBuffer());
    // Drive đôi khi vẫn trả trang HTML thay vì file: không bao giờ giao HTML cho người mua.
    if (buf.subarray(0, 15).toString("utf8").trimStart().toLowerCase().startsWith("<!doctype") || buf.subarray(0, 6).toString("utf8").toLowerCase().startsWith("<html")) {
      return NextResponse.json(
        { success: false, error: "Không tải được file từ Drive. Hãy thử lại sau hoặc liên hệ shop." },
        { status: 502 },
      );
    }
    if (isZipBuffer(buf)) {
      const license = buildLicenseText({
        productTitle: product.title || product.slug || "san-pham",
        orderCode,
        buyerEmail,
        purchasedAt: typeof tx.created_at === "string" ? tx.created_at : null,
      });
      const stamped = appendTextFileToZip(buf, LICENSE_FILENAME, license);
      if (stamped) {
        headers["Content-Type"] = "application/zip";
        headers["Content-Length"] = String(stamped.length);
        return new NextResponse(stamped as unknown as BodyInit, { headers });
      }
    }
    // Không chèn được vào nội dung ZIP (vd ZIP64): vẫn trả file gốc,
    // tên file đã mang mã đơn.
    headers["Content-Length"] = String(buf.length);
    return new NextResponse(buf as unknown as BodyInit, { headers });
  }

  // File lớn hoặc không phải ZIP: stream thẳng, tên file đã mang mã đơn.
  if (contentLength > 0) headers["Content-Length"] = String(contentLength);
  return new NextResponse(upstream.body, { headers });
}
