import Link from "next/link";
import { ArrowLeft, Code2, Database, Download, Globe, Laptop, Play, ShieldAlert, ShieldCheck, Terminal, TriangleAlert, Wrench, X } from "lucide-react";
import { TOOLS, toolSafetyLabel } from "../../lib/chocode/tools";
import { T } from "../../components/language";

const ICONS: Record<string, typeof Globe> = { Globe, Wrench, Code2, Play, Terminal, Database, Laptop, x: X };

function ToolIcon({ name }: { name: string }) {
  const Icon = ICONS[name] || Globe;
  return <Icon size={24} aria-hidden="true" />;
}

function formatDate(ts: number): string {
  const d = new Date(ts);
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

function formatBytes(bytes: number, decimals = 2): string {
  if (!bytes || bytes === 0) return "0 Bytes";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

// Card gốc Chocode (chunk 4384, module 64608):
// rounded-2xl bg-surface shadow-card ring-1 ring-card.
// Repo chưa có token shadow-card/ring-card nên dùng shadow-[var(--elevation-card)]
// và ring-card-ring (map từ --color-card-ring trong globals.css).
const CARD = "rounded-2xl bg-surface shadow-[var(--elevation-card)] ring-1 ring-card-ring transition-shadow duration-200";
const BADGE = "inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-xs font-medium";
const ROW = "flex items-center justify-between gap-3 py-2.5 text-sm";

export default async function ToolDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tool = TOOLS.find((t) => t.id === id);

  if (!tool) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 sm:py-6">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <span className={`grid size-12 place-items-center rounded-xl bg-surface text-muted shadow-[var(--elevation-card)] ring-1 ring-card-ring`}>
              <TriangleAlert size={24} aria-hidden="true" />
            </span>
            <h3 className="mt-2 text-base font-semibold text-foreground"><T k="tools.notFound" /></h3>
            <p className="max-w-[45ch] text-sm text-muted"><T k="tools.notFoundHint" /></p>
            <Link href="/tools" className="mt-2 inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border-strong bg-surface px-4 text-sm font-medium text-foreground outline-none transition-colors hover:bg-button-hover"><T k="tools.backLibrary" /></Link>
          </div>
        </div>
      </main>
    );
  }

  const safety = toolSafetyLabel(tool);
  const safetyColor = safety === "An toàn" ? "text-success" : safety === "Đang quét" ? "text-warning" : "text-muted";

  // Hộp kiểm tra bảo mật theo gốc: dữ liệu mình không có kết quả VirusTotal nên
  // trạng thái chỉ có "Chưa quét" (mặc định) hoặc "Đang quét" (safety === "scanning").
  const scan = tool.safety === "scanning"
    ? { tone: "bg-warning-bg text-warning", titleKey: "tools.scan.scanningTitle", textKey: "tools.scan.scanningText", spinner: true }
    : safety === "An toàn"
      ? { tone: "bg-success-bg text-success", titleKey: "tools.scan.cleanTitle", textKey: "tools.scan.cleanText", spinner: false }
      : { tone: "bg-neutral-bg text-neutral", titleKey: "tools.scan.unscannedTitle", textKey: "tools.scan.unscannedText", spinner: false };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 sm:py-6">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-4">
          <Link href="/tools" className="inline-flex h-8 w-fit items-center gap-2 text-sm font-medium text-muted outline-none transition-colors hover:text-foreground">
            <ArrowLeft size={16} aria-hidden="true" /> <T k="tools.backLibrary" />
          </Link>
          <div className="flex items-start gap-4">
            <span className={`grid size-12 shrink-0 place-items-center rounded-xl bg-surface text-muted shadow-[var(--elevation-card)] ring-1 ring-card-ring`}>
              <ToolIcon name={tool.icon} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h1 className="min-w-0 break-words text-xl font-semibold text-foreground">{tool.name}</h1>
                <span className={`${BADGE} bg-success-bg text-success`}><T k="tools.active" /></span>
              </div>
              <p className="mt-1 break-words text-sm text-muted"><T k={`tools.cat.${tool.category?.toLowerCase() ?? "other"}`} /> · {tool.nameEn}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-3">
          <article className={`${CARD} min-w-0 p-4 sm:p-5 lg:col-span-2`}>
            <h2 className="text-lg font-semibold text-foreground"><T k="tools.introTitle" /></h2>
            <div className="tool-article mt-3 min-w-0 break-words" dangerouslySetInnerHTML={{ __html: tool.descriptionHtml }} />
          </article>

          <aside className="flex min-w-0 flex-col gap-3">
            <div className={`${CARD} p-4 sm:p-5`}>
              <a href={tool.downloadUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground outline-none transition-colors hover:bg-primary-hover">
                <Download size={16} className="shrink-0" aria-hidden="true" />
                <span className="truncate"><T k="tools.downloadFree" /></span>
              </a>
              <p className="mt-3 text-xs text-muted [text-wrap:pretty]"><T k="tools.downloadNote" /></p>

              <h3 className="mt-5 text-sm font-semibold text-foreground"><T k="tools.fileSpecs" /></h3>
              <dl className="mt-1 divide-y divide-border">
                <div className={ROW}>
                  <dt className="text-muted"><T k="tools.fileFormat" /></dt>
                  <dd><span className={`${BADGE} bg-primary-light font-mono text-primary`}>{tool.fileType ? tool.fileType.toUpperCase() : "ZIP"}</span></dd>
                </div>
                <div className={ROW}>
                  <dt className="text-muted"><T k="tools.fileSize" /></dt>
                  <dd className="font-medium tabular-nums text-foreground">{tool.fileSize ? formatBytes(tool.fileSize) : "N/A"}</dd>
                </div>
                <div className={ROW}>
                  <dt className="text-muted"><T k="tools.releaseDate" /></dt>
                  <dd className="font-medium tabular-nums text-foreground">{formatDate(tool.createdAt)}</dd>
                </div>
                <div className={ROW}>
                  <dt className="text-muted"><T k="tools.safetyLevel" /></dt>
                  <dd className={`font-medium ${safetyColor}`}>{safety === "An toàn" ? <T k="tools.safety.cleanDetail" /> : safety === "Đang quét" ? <T k="tools.safety.scanning" /> : <T k="tools.safety.notScanned" />}</dd>
                </div>
              </dl>
            </div>

            <div className={`${CARD} p-4 sm:p-5`}>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <ShieldCheck size={16} className="text-muted" aria-hidden="true" /> <T k="tools.securityCheck" />
              </h3>
              <div className={`mt-3 flex items-start gap-3 rounded-xl p-3 ${scan.tone}`}>
                {scan.spinner ? (
                  <span className="mt-0.5 size-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
                ) : safety === "An toàn" ? (
                  <ShieldCheck size={20} className="shrink-0" aria-hidden="true" />
                ) : (
                  <ShieldAlert size={20} className="shrink-0" aria-hidden="true" />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-medium"><T k={scan.titleKey} /></p>
                  <p className="mt-0.5 text-xs"><T k={scan.textKey} /></p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
