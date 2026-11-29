import Image from "next/image";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { COURSES } from "../lib/chocode/course";
import { getCmsSettings, type CmsCourse } from "@/app/lib/cms";

// Đọc CMS (cms_courses); lỗi/trống → fallback dữ liệu cứng. Trang dynamic để
// sửa CMS là thấy ngay, không cần deploy lại.
export const dynamic = "force-dynamic";

async function loadCourses(): Promise<CmsCourse[]> {
  const settings = await getCmsSettings(["cms_courses"]);
  const raw = settings["cms_courses"] as { courses?: unknown } | undefined;
  if (raw && Array.isArray(raw.courses)) {
    return (raw.courses as CmsCourse[]).filter((c) => !c.hidden);
  }
  return COURSES;
}

// Thẻ khoá học gốc Chocode (/courses, chunk page-a892c076118e1df1):
// rounded-2xl bg-surface shadow-card ring-1 ring-card, hover chỉ đổi shadow.
// shadow-card / ring-card chưa có trong globals.css nên dùng token sẵn có:
// --elevation-card / --elevation-card-hover và --color-card-ring.
const CARD =
  "rounded-2xl bg-surface shadow-[var(--elevation-card)] ring-1 ring-card-ring flex min-w-0 flex-col overflow-hidden transition-shadow hover:shadow-[var(--elevation-card-hover)]";
const CARD_PLAIN =
  "rounded-2xl bg-surface shadow-[var(--elevation-card)] ring-1 ring-card-ring";

export default async function CoursesPage() {
  const courses = await loadCourses();

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
      <div className="flex flex-col gap-6">
        <p className="max-w-2xl text-sm text-muted [text-wrap:pretty]">
          Nơi trang bị kiến thức Vibe Coding, chế tạo Tool MMO, tự động hoá bot và tối ưu hoá thu nhập thụ động bền vững.
        </p>

        {courses.length === 0 ? (
          <div className={`${CARD_PLAIN} flex flex-col items-center justify-center px-6 py-10 text-center`}>
            <div className="mb-4 grid size-12 place-items-center rounded-xl bg-background text-muted">
              <GraduationCap className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mb-1 text-base font-semibold text-foreground">Chưa có khoá học nào</h3>
            <p className="mb-4 max-w-[45ch] text-sm text-muted">
              Hệ thống khoá học đang được cập nhật. Vui lòng quay lại sau.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {courses.map((c) => (
              <article key={c.id} className={CARD}>
                <Link
                  href={`/courses/${c.id}`}
                  className="relative block aspect-[16/10] w-full shrink-0 bg-secondary outline-none"
                >
                  {c.coverUrl ? (
                    <Image
                      src={c.coverUrl}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1536px) 33vw, 25vw"
                      className="absolute inset-0 size-full object-cover"
                    />
                  ) : (
                    <span className="absolute inset-0 grid place-items-center text-muted">
                      <GraduationCap className="size-6" aria-hidden="true" />
                    </span>
                  )}
                </Link>
                <div className="flex flex-1 flex-col p-4">
                  <Link href={`/courses/${c.id}`} className="block outline-none hover:underline">
                    <h3 className="line-clamp-2 break-words text-base font-semibold text-foreground [text-wrap:pretty]">
                      {c.title}
                    </h3>
                  </Link>
                  {c.tags.length > 0 && (
                    <p className="mt-2 truncate text-xs text-muted">{c.tags.join(" · ")}</p>
                  )}
                  <p className="mt-3 flex flex-wrap items-center gap-x-2 text-xs tabular-nums text-muted">
                    <span>{c.sessionsCount} bài học</span>
                    <span aria-hidden="true">·</span>
                    <span>{c.estimatedDuration}</span>
                    <span aria-hidden="true">·</span>
                    <span>{c.requiredLevel}</span>
                    {c.price > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-foreground">
                          {c.price.toLocaleString("vi-VN")}đ
                        </span>
                      </>
                    )}
                  </p>
                  <div className="mt-auto pt-4">
                    <Link href={`/courses/${c.id}`} className="chocode-btn-secondary w-full">
                      <GraduationCap size={16} aria-hidden="true" /> Xem chi tiết
                    </Link>
                    <p className="mt-2 text-center text-xs text-muted">
                      Khoá học trả phí hoặc giới hạn. Liên hệ Admin để cấp quyền.
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
