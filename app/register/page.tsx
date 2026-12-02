// Đăng nhập chỉ còn bằng Google nên đăng ký cũng là đăng nhập:
// chuyển thẳng về /login (giữ ?next=).
import { redirect } from "next/navigation";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const next = params.next;
  redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
}
