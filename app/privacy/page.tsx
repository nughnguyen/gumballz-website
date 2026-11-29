import Link from "next/link";
import { ArrowRight, Database, Eye, LockKeyhole, Mail, ShieldCheck, UserRound } from "lucide-react";

const sections = [
  { id: "du-lieu-xu-ly", icon: Database, title: "Dữ liệu chúng tôi xử lý", tone: "bg-[var(--primary)] text-white", body: "Tùy cách bạn sử dụng Hub, dữ liệu có thể gồm thông tin tài khoản do bạn cung cấp, mã đơn và trạng thái thanh toán, sản phẩm hoặc license đã mua, cùng thông tin cần thiết để hỗ trợ giao dịch. Thông tin thanh toán được xử lý qua phương thức thanh toán bạn chọn." },
  { id: "cach-su-dung", icon: Eye, title: "Cách sử dụng dữ liệu", tone: "bg-[var(--primary-light)] text-[var(--primary)]", body: "Dữ liệu được dùng để đăng nhập, tạo và tra cứu đơn hàng, giao sản phẩm số hoặc key, ngăn giao dịch sai lệch và phản hồi yêu cầu hỗ trợ. Chúng tôi không bán dữ liệu cá nhân của bạn." },
  { id: "luu-tru-chia-se", icon: LockKeyhole, title: "Lưu trữ và chia sẻ", tone: "bg-[var(--primary-light)] text-[var(--primary)]", body: "Dữ liệu được lưu trong các dịch vụ cần thiết để vận hành website, chẳng hạn hạ tầng Supabase, và chỉ chia sẻ với nhà cung cấp thanh toán hoặc lưu trữ khi cần hoàn tất dịch vụ. Mỗi nhà cung cấp có chính sách riêng của họ." },
  { id: "quyen-cua-ban", icon: UserRound, title: "Quyền của bạn", tone: "bg-[var(--primary-light)] text-[var(--primary)]", body: "Bạn có thể yêu cầu xem, sửa hoặc xóa dữ liệu gắn với tài khoản, tùy theo nghĩa vụ lưu trữ giao dịch và yêu cầu pháp luật. Hãy liên hệ chúng tôi từ email gắn với tài khoản để xác minh yêu cầu." },
];

const toc = [
  ...sections.map((s) => ({ id: s.id, label: s.title })),
  { id: "cookie", label: "Cookie và dịch vụ bên ngoài" },
];

export default function PrivacyPage() {
  return <main className="min-h-screen bg-[var(--background)] px-5 pb-20 pt-6 text-[var(--foreground)] md:px-10"><div className="mx-auto max-w-6xl">
    <header className="border-b border-[var(--border-strong)] pb-6"><div className="flex flex-wrap items-start justify-between gap-3"><span className="chocode-badge"><ShieldCheck size={15}/> PRIVACY / DATA</span><nav aria-label="Chuyển đổi trang pháp lý" className="flex gap-1 rounded-full bg-[var(--secondary)] p-1"><Link href="/privacy" aria-current="page" className="rounded-full bg-[var(--primary)] px-3.5 py-1.5 text-xs font-black text-white">Quyền riêng tư</Link><Link href="/terms" className="rounded-full px-3.5 py-1.5 text-xs font-bold text-[var(--muted)] hover:text-[var(--foreground)]">Điều khoản dịch vụ</Link></nav></div><h1 className="mt-5 max-w-4xl text-3xl font-black uppercase leading-[1.12] tracking-[-.05em] sm:text-4xl md:text-5xl">Chính sách <span className="bg-[var(--primary)] px-2 text-white box-decoration-clone py-[0.1em]">quyền riêng tư</span></h1><p className="mt-4 max-w-2xl text-base font-semibold leading-7 text-[var(--muted)]">Thông tin nào được dùng để vận hành GumballZ Hub, vì sao cần dùng và cách bạn có thể gửi yêu cầu về dữ liệu.</p><p className="mt-3 text-xs font-bold text-[var(--muted)]">Cập nhật lần cuối: 30/10/2026</p></header>
    {/* Mục lục: nhảy nhanh tới từng mục trong trang. */}
    <nav aria-label="Mục lục chính sách" className="mt-6 flex flex-wrap gap-2">
      {toc.map((t) => <a key={t.id} href={`#${t.id}`} className="rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)]/80 shadow-[var(--elevation-card)] transition-colors hover:border-[var(--border-focus)] hover:text-[var(--primary)]">{t.label}</a>)}
    </nav>
    <section className="mt-6 grid gap-5 md:grid-cols-2">{sections.map(({id,icon:Icon,title,tone,body},i)=><article key={title} id={id} className="chocode-card scroll-mt-28 bg-[var(--surface)] p-6 sm:p-8"><div className="flex items-center gap-4"><span className={`grid size-12 place-items-center rounded-xl border border-[var(--border-strong)] ${tone} shadow-[var(--elevation-card)]`}><Icon size={21}/></span><span className="font-mono text-xs font-black">0{i+1}</span></div><h2 className="mt-6 text-2xl font-black">{title}</h2><p className="mt-3 text-sm font-medium leading-7 text-[var(--muted)]">{body}</p></article>)}</section>
    <section id="cookie" className="chocode-card mt-6 scroll-mt-28 bg-[var(--background)] p-6 sm:p-8"><h2 className="text-xl font-black">Cookie và dịch vụ bên ngoài</h2><p className="mt-3 max-w-4xl text-sm font-semibold leading-7 text-[var(--muted)]">Website có thể dùng cookie hoặc bộ nhớ trình duyệt để duy trì phiên đăng nhập. Các liên kết tới Discord, GitHub và cổng thanh toán mở dịch vụ của bên thứ ba; khi rời website, chính sách của dịch vụ đó sẽ áp dụng.</p></section>
    <section className="mt-6 flex flex-col gap-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-[var(--elevation-card)] sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-xl font-black">Cần gửi yêu cầu về dữ liệu?</h2><p className="mt-1 text-sm font-semibold text-[var(--muted)]">Liên hệ qua email hỗ trợ và mô tả tài khoản hoặc giao dịch liên quan.</p></div><a href="mailto:contact.gumballz@gmail.com" className="chocode-btn w-fit"><Mail size={16}/> Liên hệ hỗ trợ</a></section>
    <p className="mt-8 text-sm font-semibold text-[var(--muted)]">Xem thêm <Link href="/terms" className="font-black underline underline-offset-4">Điều khoản dịch vụ <ArrowRight className="inline" size={14}/></Link>.</p>
  </div></main>;
}
