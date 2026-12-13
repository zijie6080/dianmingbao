import Link from "next/link";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "overview", label: "概览", path: "" },
  { key: "students", label: "学生名单", path: "/students" },
  { key: "history", label: "签到记录", path: "?view=history" },
  { key: "answers", label: "课堂答题", path: "?view=answers" },
  { key: "stats", label: "考勤统计", path: "/attendance" },
] as const;

export type CourseTabKey = (typeof TABS)[number]["key"];

/** 课程内的二级导航（飞书 / Notion 式下划线标签） */
export function CourseTabs({ courseId, active }: { courseId: string; active: CourseTabKey }) {
  return (
    <nav
      aria-label="课程导航"
      className="subject-tabs -mt-1 mb-6 flex flex-wrap justify-between gap-x-1 border-b border-border sm:justify-start sm:gap-x-7"
    >
      {TABS.map((t) => (
        <Link
          key={t.key}
          href={`/courses/${courseId}${t.path}`}
          aria-current={active === t.key ? "page" : undefined}
          className={cn(
            "-mb-px border-b-2 py-3 text-[13px] sm:text-[15px] transition-colors",
            active === t.key
              ? "border-primary font-semibold text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
