import Link from "next/link";
import { ArrowLeft, Download, Globe, ShieldCheck } from "lucide-react";
import { TOOLS, toolCategoryLabel, toolSafetyLabel } from "../../lib/chocode/tools";

function formatDate(ts: number): string {
  const d = new Date(ts);
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

function fileTypeLabel(t: string | null): string {
  if (t === "git") return "GIT";
  if (t === "zip") return "ZIP";
  return "Khác";
}

export default async function ToolDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tool = TOOLS.find((t) => t.id === id);

  if (!tool) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
        <div className="chocode-card p-10 text-center">
          <h1 className="text-2xl font-black text-[var(--foreground)]">Không tìm thấy phần mềm</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">Phần mềm này không có trong thư viện.</p>
          <Link href="/tools" className="chocode-btn mt-6">Quay lại thư viện</Link>
        </div>
      </main>
    );
  }

  const safety = toolSafetyLabel(tool);

  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-[var(--muted)]">
        <Link href="/" className="hover:text-[var(--primary)]">Trang chủ</Link>
        <span aria-hidden="true">/</span>
        <Link href="/tools" className="hover:text-[var(--primary)]">Thư viện Tool</Link>
        <span aria-hidden="true">/</span>
        <span className="min-w-0 truncate text-[var(--foreground)]">{tool.name}</span>
      </nav>
      <Link href="/tools" className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--primary)] hover:underline"><ArrowLeft size={16} /> Quay lại thư viện</Link>

      <header>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-black text-[var(--foreground)] sm:text-3xl">{tool.name}</h1>
          <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-black uppercase text-emerald-600">Đang hoạt động</span>
        </div>
        <p className="mt-2 text-sm font-semibold text-[var(--muted)]">{toolCategoryLabel(tool.category)} • {formatDate(tool.createdAt)}</p>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <article className="chocode-card min-w-0 p-5 sm:p-7">
          <div className="tool-article text-sm leading-7 text-[var(--foreground)]" dangerouslySetInnerHTML={{ __html: tool.descriptionHtml }} />
        </article>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="chocode-card p-5">
            <a href={tool.downloadUrl} target="_blank" rel="noreferrer" className="chocode-btn w-full justify-center text-sm"><Download size={16} /> Tải xuống phần mềm miễn phí</a>
            <p className="mt-3 text-xs leading-5 text-[var(--muted)]">Tải xuống từ kho chính thức của tác giả. Kiểm tra kỹ trước khi chạy trên máy của bạn.</p>
          </div>

          <div className="chocode-card p-5">
            <h2 className="text-sm font-black uppercase tracking-wide text-[var(--foreground)]">Thông số tập tin</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-[var(--muted)]">Định dạng</dt><dd className="font-bold">{fileTypeLabel(tool.fileType)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-[var(--muted)]">Dung lượng</dt><dd className="font-bold">N/A</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-[var(--muted)]">Ngày phát hành</dt><dd className="font-bold">{formatDate(tool.createdAt)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-[var(--muted)]">Độ an toàn</dt><dd className="font-bold">{safety}</dd></div>
            </dl>
          </div>

          <div className="chocode-card p-5">
            <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wide text-[var(--foreground)]"><ShieldCheck size={16} className="text-[var(--primary)]" /> Kiểm tra bảo mật</h2>
            <p className="mt-2 text-sm font-bold">{safety}</p>
            <p className="mt-1 text-xs leading-5 text-[var(--muted)]">Tool này chưa được quét bằng VirusTotal. Hãy tự kiểm tra trước khi chạy trên máy của bạn.</p>
            <a href="https://www.virustotal.com" target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--primary)] hover:underline"><Globe size={15} /> Mở VirusTotal</a>
          </div>
        </aside>
      </div>
    </main>
  );
}
