// Dữ liệu Khoá học — copy từ chocode.com.vn (API công khai /api/content/courses).
// Metadata khoá học là thật (tên, 28 bài, 20 giờ, miễn phí, tags, ảnh bìa).
// CHƯA LẤY ĐƯỢC danh sách bài học: API bài học của Chocode yêu cầu đăng nhập.
// Mục lục chương/bài dưới đây là khung giữ chỗ theo đúng cấu trúc đã đo
// (9 chương, 28 bài) — user thay bằng khoá học của mình sau, kèm video + quiz thật.
export type CourseLesson = { title: string; videoUrl: string | null; hasQuiz: boolean; downloadUrl?: string | null };
export type CourseChapter = { title: string; lessons: CourseLesson[] };
export type ChocodeCourse = {
  id: string;
  title: string;
  sessionsCount: number;
  estimatedDuration: string;
  requiredLevel: string;
  price: number;
  tags: string[];
  coverUrl: string;
  chapters: CourseChapter[];
};

function placeholderChapters(): CourseChapter[] {
  // Phân bổ 28 bài vào 9 chương (3-3-3-3-3-3-3-3-4). Tiêu đề bài là giữ chỗ.
  const counts = [3, 3, 3, 3, 3, 3, 3, 3, 4];
  let n = 0;
  return counts.map((c, ci) => ({
    title: `Chương ${ci + 1}`,
    lessons: Array.from({ length: c }, () => {
      n += 1;
      return { title: `Bài ${n}`, videoUrl: null, hasQuiz: n === 1 };
    }),
  }));
}

export const COURSES: ChocodeCourse[] = [
  {
    id: "-OwRoYbyPXeWgm3lPxb3",
    title: "N8n từ cơ bản đến pro vip",
    sessionsCount: 28,
    estimatedDuration: "20 giờ",
    requiredLevel: "Beginner",
    price: 0,
    tags: ["n8n", "Automation", "AI Agent", "Workflow", "No-code"],
    // Ảnh bìa host trên Cloudinary của Chocode (URL gốc). Lưu ý: trong VM
    // này proxy resolve Cloudinary ra IP riêng nên next/image chặn fetch
    // upstream (Next 16 chống SSRF) — ảnh chỉ vỡ ở dev local, trên Vercel
    // (IP công khai) vẫn hiển thị bình thường. File jpg đã nén sẵn để dự
    // phòng nằm ở your_files/gumballz-full-clone/n8n-co-ban-den-pro-vip.jpg.
    coverUrl: "https://res.cloudinary.com/do09zkkje/image/upload/v1782895172/course_covers/iaupk0zt5zyvlwdsygdo.png",
    chapters: placeholderChapters(),
  },
];
