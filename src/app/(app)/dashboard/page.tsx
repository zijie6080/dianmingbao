import { Flight } from "@/components/app/flight";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, ChevronRight, Megaphone } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { RandomPickerDialog } from "@/components/courses/random-picker";
import { StartQuizDialog } from "@/components/quiz/start-quiz-dialog";
import { PRESENT_RECORD_WHERE, getDashboardData, getSessionCounts, sessionRate } from "@/lib/stats";
import { MiniBars } from "@/components/app/charts";
import { formatHourMinute, formatMonthDay, formatMonthDayWeekday, greeting } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { PageHeader, RateText, Section, StatStrip } from "@/components/app/ui";
import { CourseAvatar } from "@/components/app/course-visuals";
import { CreateCourseDialog } from "@/components/courses/course-form";
import { ClassroomIllustration } from "@/components/app/illustrations";
import { StartAttendanceDialog } from "@/components/attendance/qr-display";
import type { DashboardData } from "@/types";

type CourseCard = DashboardData["recentCourses"][number];

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [data, profile, announcement] = await Promise.all([
    getDashboardData(user.userId),
    prisma.user.findUnique({ where: { id: user.userId }, select: { name: true } }),
    prisma.appConfig.findUnique({ where: { key: "announcement" }, select: { value: true } }),
  ]);

  const now = new Date();
  const courses = data.recentCourses;
  // 「继续上课」：优先正在签到的课程，其次最近上过的课
  const focus =
    courses.find((c) => c.hasActiveSession) ??
    [...courses].filter((c) => c.lastSessionAt).sort((a, b) => b.lastSessionAt!.localeCompare(a.lastSessionAt!))[0] ??
    courses[0];

  return (
    <>
      <PageHeader
        title={`${greeting(now)}，${profile?.name || "老师"}`}
        description={formatMonthDayWeekday(now)}
        actions={data.courseCount > 0 ? <CreateCourseDialog /> : undefined}
      />

      {announcement?.value.trim() && (
        <div className="mb-6 flex items-start gap-2.5 rounded-lg border border-border bg-muted px-4 py-3 text-sm">
          <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <p className="whitespace-pre-wrap">{announcement.value}</p>
        </div>
      )}

      {data.courseCount === 0 ? (
        <GettingStarted />
      ) : (
        <>
          {focus && <FocusCard course={focus} />}

          <StatStrip
            className="mt-6"
            items={[
              { label: "课程", value: data.courseCount, unit: "门" },
              { label: "学生", value: data.studentCount, unit: "人" },
              { label: "累计签到", value: data.semesterSessionCount, unit: "次" },
              {
                label: "平均出勤率",
                value: data.semesterSessionCount > 0 ? `${data.averageAttendanceRate.toFixed(1)}%` : "—",
              },
            ]}
          />

          {courses.length > 1 && (
            <Section
              title="其他课程"
              action={
                <Button variant="ghost" size="sm" className="text-muted-foreground" asChild>
                  <Link href="/courses">
                    全部课程
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              }
            >
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {courses
                  .filter((c) => c.id !== focus?.id)
                  .slice(0, 6)
                  .map((c) => (
                    <CourseTile key={c.id} course={c} />
                  ))}
              </div>
            </Section>
          )}
        </>
      )}
    </>
  );
}

/** 课程来自当前教师的课程列表。仅取当前课需要的名单和最近三次签到。 */
async function FocusCard({ course }: { course: CourseCard }) {
  const path = `/courses/${course.id}`;
  const [students, recent] = await Promise.all([
    prisma.student.findMany({
      where: { courseId: course.id },
      select: { id: true, studentId: true, name: true },
      orderBy: { studentId: "asc" },
    }),
    prisma.attendanceSession.findMany({
      where: { courseId: course.id },
      orderBy: { startTime: "desc" },
      take: 3,
      select: { id: true, startTime: true },
    }),
  ]);
  const latest = recent[0];
  const [present, counts] = await Promise.all([
    latest
      ? prisma.attendanceRecord.findMany({
          where: { sessionId: latest.id, ...PRESENT_RECORD_WHERE },
          select: { studentId: true },
        })
      : null,
    getSessionCounts(recent.map((s) => s.id)),
  ]);
  return (
    <>
      <section className="desk-focus paper-sky">
        <Flight />
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm font-medium text-primary">
            <span className="size-2 rounded-full bg-current" />
            {course.hasActiveSession ? "签到进行中" : "继续上课"}
          </span>
          <Link className="course-link flex items-center gap-1 py-2 text-sm hover:text-primary" href={path}>
            进入课程 <ArrowRight size={16} />
          </Link>
        </div>
        <h2 className="mt-5 text-3xl font-semibold tracking-tight wrap-anywhere sm:text-[40px] sm:leading-tight">
          {course.name}
        </h2>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-muted-foreground">
          {course.semester}
          <Link href={path + "/students"} className="hover:text-primary">
            {course.studentCount} 名学生
          </Link>
          <Link href={path + "?view=answers"} className="hover:text-primary">
            {course.quizCount} 次答题
          </Link>
        </div>
        <div className="desk-actions mt-7 flex flex-wrap gap-2 [&_button]:min-h-11">
          {course.studentCount === 0 ? (
            <Button asChild size="lg">
              <Link href={path + "/students"}>导入学生名单</Link>
            </Button>
          ) : (
            <>
              <StartAttendanceDialog
                courseId={course.id}
                courseName={course.name}
                studentCount={course.studentCount}
                hasActiveSession={course.hasActiveSession}
              />
              <StartQuizDialog courseId={course.id} courseName={course.name} studentCount={course.studentCount} />
              <RandomPickerDialog
                students={students}
                presentIds={present?.map((r) => r.studentId) ?? null}
                presentLabel={latest ? `${formatMonthDay(latest.startTime)}签到到场` : undefined}
              />
            </>
          )}
        </div>
      </section>
      {latest && (
        <Section
          title="最近签到"
          action={
            <Link className="flex items-center gap-2 py-1 text-primary hover:underline" href={path + "?view=history"}>
              全部记录 <ChevronRight size={15} />
            </Link>
          }
        >
          <div className="ledger divide-y">
            {recent.map((s) => {
              const { present, leave } = counts.get(s.id)!;
              return (
                <Link
                  key={s.id}
                  className="num flex min-h-14 items-center gap-2 py-2 hover:bg-muted sm:gap-5"
                  href={path + "/attendance/" + s.id}
                >
                  <span className="min-w-20 font-medium sm:w-40">{formatMonthDayWeekday(s.startTime)}</span>
                  <span className="text-muted-foreground">{formatHourMinute(s.startTime)}</span>
                  <span className="ml-auto text-muted-foreground">
                    {present}/{course.studentCount} 到场
                  </span>
                  <span className="flex items-center justify-end gap-4 font-semibold">
                    <span className="meter hidden sm:block" aria-hidden="true">
                      <i style={{ width: sessionRate(present, leave, course.studentCount) + "%" }} />
                    </span>
                    <span className="w-14 text-right">{sessionRate(present, leave, course.studentCount).toFixed(1)}%</span>
                  </span>
                  <ChevronRight className="hidden text-muted-foreground sm:block" size={16} />
                </Link>
              );
            })}
          </div>
        </Section>
      )}
    </>
  );
}

function CourseTile({ course }: { course: CourseCard }) {
  const hasData = course.sessionCount > 0 && course.studentCount > 0;
  return (
    <Link
      href={`/courses/${course.id}`}
      className="group flex flex-col rounded-xl border border-border bg-background p-4 transition-all hover:border-[var(--hover-border)] hover:shadow-[0_4px_16px_-8px_rgba(15,15,15,0.15)]"
    >
      <div className="flex items-start gap-3">
        <CourseAvatar id={course.id} name={course.name} size={36} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{course.name}</p>
          <p className="text-[13px] text-muted-foreground">{course.semester}</p>
        </div>
        {course.hasActiveSession && <span className="tag tag-green">签到中</span>}
      </div>

      <div className="mt-5 flex items-end justify-between gap-3">
        <div>
          <p className="text-xl">
            <RateText rate={course.averageAttendanceRate} empty={!hasData} />
          </p>
          <p className="text-xs text-muted-foreground">平均出勤率</p>
        </div>
        <MiniBars values={course.recentRates} />
      </div>

      <p className="mt-3 flex items-center justify-between text-[13px] text-muted-foreground">
        <span>
          {course.studentCount} 名学生 · 签到 {course.sessionCount} 次
        </span>
        <ChevronRight className="h-4 w-4 opacity-60 transition-transform group-hover:translate-x-0.5" />
      </p>
    </Link>
  );
}

/** 首次使用：三步引导，代替空白页 */
function GettingStarted() {
  const steps = [
    { title: "新建课程", desc: "填写课程名称和学期，几秒完成。" },
    { title: "导入学生名单", desc: "上传 Excel（学号 + 姓名），学生签到时按姓名匹配。" },
    { title: "上课发起签到", desc: "投屏二维码，学生微信扫码，课后一键导出考勤表。" },
  ];
  return (
    <div className="first-lesson paper-sky overflow-hidden rounded-xl border border-border p-6 sm:p-8">
      <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">三步开始使用点名宝</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            第一次上课前花 2 分钟准备好名单，之后每节课 30 秒发起签到。
          </p>
        </div>
        <div className="shrink-0 self-center sm:-mt-2">
          <ClassroomIllustration />
        </div>
      </div>
      <ol className="mt-6 grid gap-3 sm:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="rounded-lg border border-border bg-background p-4">
            <span className="num flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">
              {i + 1}
            </span>
            <p className="mt-3 font-medium">{s.title}</p>
            <p className="mt-1 text-[13px] text-muted-foreground">{s.desc}</p>
          </li>
        ))}
      </ol>
      <div className="mt-6">
        <CreateCourseDialog />
      </div>
    </div>
  );
}
