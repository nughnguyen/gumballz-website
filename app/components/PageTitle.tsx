"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Tiêu đề tab trình duyệt đổi theo trang (trang chủ "GumballZ Hub",
// bấm vào đơn thì tab đổi thành "đơn hàng"). Trang chủ chỉ hiện tên thương
// hiệu, các trang khác hiện tên trang (không gắn hậu tố thương hiệu).
// Metadata ở layout.tsx chỉ là mặc định cho lần tải đầu; component này cập
// nhật document.title mỗi khi đổi trang (kể cả điều hướng phía client).
//
// Vì sao dùng MutationObserver thay vì gán 1 lần: Next.js App Router tự
// đồng bộ document.title từ metadata sau khi hydration/điều hướng, và nó
// chạy SAU effect này nên sẽ ghi đè về "GumballZ Hub". Observer theo dõi
// thẻ <title> và đặt lại tiêu đề đúng mỗi khi bị ghi đè — kiểm chứng thật:
// effect chạy 2 lần với pathname "/orders" nhưng tab vẫn "GumballZ Hub".
const TITLES: Record<string, string> = {
  "/": "GumballZ Hub",
  "/store": "Cửa hàng",
  "/store/acc-game": "Tài khoản game",
  "/store/acc-nguon": "Tài khoản nguồn",
  "/store/coiz": "Nạp Coiz",
  "/store/cong-dong": "Tài khoản cộng đồng",
  "/store/tui-mu": "Túi mù",
  "/game-accounts": "Tài khoản game",
  "/keys": "Key",
  "/keys/mod-menu": "Key Mod Menu",
  "/keys/roblox": "Key Roblox",
  "/keys/activate": "Kiểm tra key",
  "/keys/apps": "Kích hoạt bản quyền",
  "/keys/claim": "Nhận key",
  "/key/free": "Key miễn phí",
  "/key/receive": "Nhận key",
  "/orders": "Đơn dịch vụ",
  "/orders/new": "Đặt dịch vụ",
  "/history": "Đã mua",
  "/account": "Ví tiền",
  "/profile": "Hồ sơ",
  "/login": "Đăng nhập",
  "/register": "Đăng ký",
  "/courses": "Khoá học",
  "/tools": "Thư viện Tool",
  "/docs": "Tài liệu",
  "/docs/mc": "Tài liệu Minecraft",
  "/docs/roblox": "Tài liệu Roblox",
  "/roblox": "Roblox",
  "/roblox/docs": "Tài liệu Roblox",
  "/forum": "Diễn đàn",
  "/messages": "Tin nhắn",
  "/assistant": "Trợ lý AI",
  "/my-shop": "Gian hàng của tôi",
  "/lucky-wheel": "Vòng quay may mắn",
  "/minecraft/pay": "Nạp xu Minecraft",
  "/payment": "Thanh toán",
  "/downloads": "Tải xuống",
  "/contact": "Liên hệ",
  "/privacy": "Chính sách bảo mật",
  "/terms": "Điều khoản dịch vụ",
  "/admin": "Quản trị",
};

// Trang chi tiết (slug/id/code động) dùng tiêu đề của mục cha.
const PREFIX_TITLES: [string, string][] = [
  ["/store/cong-dong", "Tài khoản cộng đồng"],
  ["/store/acc-game", "Tài khoản game"],
  ["/store/acc-nguon", "Tài khoản nguồn"],
  ["/store/tui-mu", "Túi mù"],
  ["/store", "Sản phẩm"],
  ["/courses", "Khoá học"],
  ["/tools", "Tool"],
  ["/forum", "Diễn đàn"],
  ["/stores", "Gian hàng"],
  ["/key/free", "Key miễn phí"],
  ["/admin/orders", "Quản trị — Đơn hàng"],
  ["/admin/users", "Quản trị — Người dùng"],
  ["/admin/products", "Quản trị — Sản phẩm"],
  ["/admin/keys", "Quản trị — Key"],
  ["/admin/wallet", "Quản trị — Ví"],
  ["/admin/lucky-wheel", "Quản trị — Vòng quay"],
  ["/admin/content", "Quản trị — Nội dung"],
  ["/admin/settings", "Quản trị — Cài đặt"],
  ["/admin/game-accounts", "Quản trị — Tài khoản game"],
  ["/admin/downloads", "Quản trị — Tải xuống"],
  ["/admin/vouchers", "Quản trị — Voucher"],
  ["/admin/external-accounts", "Quản trị — Tài khoản ngoài"],
  ["/admin", "Quản trị"],
  ["/docs", "Tài liệu"],
  ["/roblox", "Roblox"],
];

function titleFor(pathname: string): string {
  if (TITLES[pathname]) return TITLES[pathname];
  for (const [prefix, title] of PREFIX_TITLES) {
    if (pathname === prefix || pathname.startsWith(prefix + "/")) return title;
  }
  return "GumballZ Hub";
}

export default function PageTitle() {
  const pathname = usePathname();
  useEffect(() => {
    const expected = titleFor(pathname ?? "/");
    const apply = () => {
      if (document.title !== expected) document.title = expected;
    };
    apply();
    // Next.js THAY CẢ THẺ <title> (không chỉ đổi chữ) mỗi lần điều hướng
    // phía client, nên observer gắn vào thẻ <title> cũ sẽ bị "mồ côi".
    // Vì vậy theo dõi cả <head>: khi thẻ <title> mới xuất hiện thì gắn
    // lại observer vào nó, rồi đặt lại tiêu đề đúng.
    let titleObs: MutationObserver | null = null;
    const watchTitle = () => {
      const el = document.querySelector("title");
      if (!el) return;
      if (titleObs && el === (watchTitle as unknown as { el?: Element }).el) return;
      titleObs?.disconnect();
      (watchTitle as unknown as { el?: Element }).el = el;
      titleObs = new MutationObserver(apply);
      titleObs.observe(el, { childList: true, characterData: true, subtree: true });
    };
    const headObs = new MutationObserver(() => {
      watchTitle();
      apply();
    });
    headObs.observe(document.head, { childList: true, subtree: true, characterData: true });
    watchTitle();
    return () => {
      headObs.disconnect();
      titleObs?.disconnect();
    };
  }, [pathname]);
  return null;
}
