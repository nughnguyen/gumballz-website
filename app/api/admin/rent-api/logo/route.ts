// Cấp signed URL để admin tải logo ứng dụng thuê API lên Supabase Storage.
// Mẫu theo /api/admin/products/images: client POST { files: [{ type, size }] }
// rồi PUT file lên signed URL bằng supabase-js uploadToSignedUrl.
// Logo lưu dưới rent-api-logos/, dùng chung bucket game-account-screenshots.
import { NextResponse } from "next/server";
import { requireAdmin } from "@/app/utils/adminAuth";
import { serverSupabase } from "@/app/utils/supabaseServer";

export async function POST(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null);
  const files = body?.files;
  if (!Array.isArray(files) || files.length !== 1 || files.some((file) => !file || !["image/jpeg", "image/png", "image/webp"].includes(file.type) || !Number.isInteger(file.size) || file.size < 1 || file.size > 10 * 1024 * 1024)) {
    return NextResponse.json({ success: false, error: "Chỉ nhận 1 ảnh JPG, PNG hoặc WebP, tối đa 10MB." }, { status: 400 });
  }
  const file = files[0] as { type: string };
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `rent-api-logos/${crypto.randomUUID()}.${ext}`;
  const { data, error } = await serverSupabase.storage.from("game-account-screenshots").createSignedUploadUrl(path);
  if (error) {
    console.error("Rent API logo upload token creation failed", { code: error.name, message: error.message });
    const message = /bucket not found/i.test(error.message)
      ? "Bucket ảnh chưa được tạo. Chạy supabase_product_images_storage_migration.sql trong Supabase SQL Editor."
      : `Không thể chuẩn bị upload lên Supabase Storage: ${error.message}`;
    return NextResponse.json({ success: false, error: message }, { status: 503 });
  }
  return NextResponse.json({ success: true, uploads: [{ path, token: data.token, url: serverSupabase.storage.from("game-account-screenshots").getPublicUrl(path).data.publicUrl }] });
}
