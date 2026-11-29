import Link from "next/link";
import { ArrowRight, BookOpen, CircleHelp, CreditCard, Mail, MessageCircle, PackageCheck, Send, Users } from "lucide-react";
import { getCmsSettings } from "@/app/lib/cms";

const topics = [
  { icon: CreditCard, title: "Thanh toán và đơn hàng", text: "Chuẩn bị mã đơn, số tiền và thời điểm chuyển khoản để đội ngũ dễ đối soát.", href: "/account", label: "Mở tài khoản", color: "bg-[var(--primary-light)]" },
  { icon: PackageCheck, title: "Sản phẩm và license", text: "Gửi tên sản phẩm, loại key và mô tả lỗi. Đừng gửi key đầy đủ ở nơi công khai.", href: "/keys", label: "Quản lý key", color: "bg-[var(--primary-light)]" },
  { icon: BookOpen, title: "Hướng dẫn sử dụng", text: "Xem hướng dẫn cài đặt, kích hoạt key và sử dụng GumballZPay.", href: "/docs", label: "Mở tài liệu", color: "bg-[var(--primary)]" },
];

// Giá trị liên hệ trong CMS là { email: "..." } / { url: "..." }
// (theo app/lib/cms.ts); chuỗi trần chỉ để dự phòng.
function cmsContactText(value: unknown, field: "email" | "url"): string | undefined {
  if (typeof value === "string") return value.trim() || undefined;
  if (value && typeof value === "object") {
    const v = (value as Record<string, unknown>)[field];
    return typeof v === "string" && v.trim() ? v.trim() : undefined;
  }
  return undefined;
}

export default async function ContactPage() {
  const settings = await getCmsSettings(["support_email", "discord_url", "telegram_url", "zalo_url"]);
  const email = cmsContactText(settings["support_email"], "email") ?? "contact.gumballz@gmail.com";
  // CMS có giá trị thì dùng CMS; trống thì giữ env hiện tại (chưa cấu hình → "Liên kết chưa được cấu hình" như cũ).
  const pickUrl = (key: string, env?: string) => cmsContactText(settings[key], "url") ?? env;
  const communities = [
    { title: "Nhóm Discord", description: "Tham gia cộng đồng GumballZ trên Discord.", href: pickUrl("discord_url", process.env.NEXT_PUBLIC_DISCORD_URL), icon: Users, color: "bg-[var(--background)]" },
    { title: "Nhóm Telegram", description: "Theo dõi và trò chuyện cùng cộng đồng trên Telegram.", href: pickUrl("telegram_url", process.env.NEXT_PUBLIC_TELEGRAM_URL), icon: Send, color: "bg-[var(--primary)]" },
    { title: "Zalo admin", description: "Nhắn tin riêng với admin để được hỗ trợ.", href: pickUrl("zalo_url", process.env.NEXT_PUBLIC_ZALO_URL), icon: MessageCircle, color: "bg-[var(--primary-light)]" },
  ];
  return <main className="min-h-screen bg-[var(--background)] px-5 pb-20 pt-6 text-[var(--foreground)] md:px-10"><div className="mx-auto max-w-6xl">
    <header className="border-b border-[var(--border-strong)] pb-8"><span className="neo-badge bg-[var(--primary-light)]"><MessageCircle size={15}/> CONTACT / SUPPORT</span><h1 className="mt-5 max-w-4xl text-4xl font-black uppercase leading-[1.12] tracking-[-.05em] sm:text-5xl md:text-6xl">Cần hỗ trợ? <span className="bg-[var(--primary-light)] px-2 box-decoration-clone py-[0.25em] leading-[1.2]">Bắt đầu tại đây.</span></h1><p className="mt-5 max-w-2xl text-base font-semibold leading-7 text-[var(--muted)]">Chọn đúng chủ đề hoặc gửi email cho đội ngũ GumballZ Hub. Với vấn đề đơn hàng, hãy kèm mã giao dịch để chúng tôi kiểm tra nhanh hơn.</p></header>
    <section className="mt-10"><div className="mb-4"><p className="text-xs font-black tracking-[.18em]">CỘNG ĐỒNG / COMMUNITY</p><h2 className="mt-2 text-2xl font-black">Kết nối với GumballZ</h2></div><div className="grid gap-4 md:grid-cols-3">{communities.map(({title,description,href,icon:Icon,color})=><article key={title} className="neo-card flex min-h-52 flex-col bg-[var(--surface)] p-5"><span className={`grid size-11 place-items-center border border-[var(--border-strong)] ${color} shadow-[var(--elevation-card)]`}><Icon size={20}/></span><h3 className="mt-4 text-lg font-black">{title}</h3><p className="mt-1 text-sm font-medium leading-6 text-[var(--muted)]">{description}</p>{href?<a href={href} target="_blank" rel="noreferrer" className="mt-auto inline-flex items-center gap-2 pt-4 text-sm font-black underline underline-offset-4">Mở liên kết <ArrowRight size={16}/></a>:<span className="mt-auto pt-4 text-xs font-bold text-[var(--muted)]">Liên kết chưa được cấu hình</span>}</article>)}</div></section>
    <section className="mt-8 grid gap-5 md:grid-cols-3">{topics.map(({icon:Icon,title,text,href,label,color})=><article key={title} className="neo-card flex min-h-64 flex-col bg-[var(--surface)] p-6"><span className={`grid size-12 place-items-center border border-[var(--border-strong)] ${color} shadow-[var(--elevation-card)]`}><Icon size={21}/></span><h2 className="mt-5 text-xl font-black">{title}</h2><p className="mt-2 text-sm font-medium leading-6 text-[var(--muted)]">{text}</p><Link href={href} className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-black underline underline-offset-4">{label}<ArrowRight size={16}/></Link></article>)}</section>
    <section className="neo-card mt-7 grid gap-6 bg-[var(--background)] p-6 sm:p-8 md:grid-cols-[1fr_auto] md:items-center"><div><div className="flex items-center gap-3"><span className="grid size-11 place-items-center border border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--elevation-card)]"><Mail size={19}/></span><h2 className="text-2xl font-black">Gửi email hỗ trợ</h2></div><p className="mt-3 max-w-2xl text-sm font-semibold leading-6 text-[var(--muted)]">Mô tả vấn đề, mã đơn (nếu có), thời điểm phát sinh và ảnh chụp đã che thông tin nhạy cảm. Không gửi mật khẩu hoặc API secret.</p><a href={`mailto:${email}`} className="mt-3 inline-block font-black underline underline-offset-4">{email}</a></div><a href={`mailto:${email}?subject=GumballZ%20Hub%20Support`} className="neo-button w-fit"><Mail size={17}/> Soạn email</a></section>
    <aside className="mt-6 flex items-start gap-3 border border-[var(--border-strong)] bg-[var(--background)] p-5 shadow-[var(--elevation-card)]"><CircleHelp size={20} className="mt-0.5 shrink-0"/><p className="text-sm font-semibold leading-6">Cần tìm hướng dẫn trước? Mở <Link href="/docs" className="font-black underline">trang tài liệu</Link>. Xem thêm <Link href="/privacy" className="font-black underline">chính sách quyền riêng tư</Link> và <Link href="/terms" className="font-black underline">điều khoản dịch vụ</Link>.</p></aside>
  </div></main>;
}
