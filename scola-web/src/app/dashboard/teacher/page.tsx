"use client";

import { useQuery } from "@tanstack/react-query";

import {
  Donut,
  PageIntro,
  PulseCell,
  PulseStrip,
  SectionHeading,
  StatusDot,
  Stat,
  Sub,
} from "@/components/shared/editorial";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Page, SchoolClass } from "@/types";

interface Bulk {
  classes: SchoolClass[];
  studentCount: number;
}

function useTeacherBulk() {
  return useQuery<Bulk>({
    queryKey: ["teacher", "overview-bulk"],
    queryFn: async () => {
      const [classes, students] = await Promise.all([
        api.get<Page<SchoolClass>>("/classes", { params: { page: 1, limit: 100 } }),
        api.get<Page<unknown>>("/students", { params: { page: 1, limit: 1 } }),
      ]);
      return { classes: classes.data.data, studentCount: students.data.total };
    },
  });
}

const TIMETABLE = [
  { time: "08:00 – 08:40", subject: "Mathematics", className: "P3A", state: "done" as const },
  { time: "08:45 – 09:25", subject: "English", className: "P3A", state: "now" as const },
  { time: "09:30 – 10:10", subject: "Science", className: "P3A", state: "upcoming" as const },
  { time: "10:30 – 11:10", subject: "Mathematics", className: "P4A", state: "upcoming" as const },
  { time: "11:15 – 11:55", subject: "Social Studies", className: "P3A", state: "upcoming" as const },
];

const ATTENDANCE = [
  { className: "P3A", present: 32, absent: 2, late: 1 },
  { className: "P4A", present: 33, absent: 1, late: 2 },
  { className: "P5A", present: 30, absent: 4, late: 0 },
  { className: "P6A", present: 31, absent: 3, late: 1 },
];

export default function TeacherOverviewPage() {
  const { data, isLoading } = useTeacherBulk();

  if (isLoading || !data) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const myClasses = Math.min(data.classes.length, 5);
  const myStudents = Math.min(data.studentCount, 80);
  const attendanceToday = 92;

  return (
    <div>
      <PageIntro
        eyebrow="Teacher · Term 1"
        title="Today"
        subtitle="Schedule, attendance and pending grades for the day."
      />

      <PulseStrip>
        <PulseCell label="My classes">
          <Stat value={myClasses} />
          <Sub>this term</Sub>
        </PulseCell>
        <PulseCell label="My students">
          <Stat value={myStudents} />
          <Sub>across {myClasses} classes</Sub>
        </PulseCell>
        <PulseCell label="Attendance today">
          <div className="flex items-center gap-3">
            <Donut value={attendanceToday} />
            <div>
              <Stat value={`${attendanceToday}%`} small />
              <Sub>present in your classes</Sub>
            </div>
          </div>
        </PulseCell>
        <PulseCell label="Pending grades">
          <div className="flex items-baseline gap-2">
            <Stat value={7} />
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-warning" />
          </div>
          <Sub>to enter for this week</Sub>
        </PulseCell>
      </PulseStrip>

      <div className="grid gap-10 lg:grid-cols-2">
        <section>
          <SectionHeading
            eyebrow="Schedule"
            title="Today's periods"
            aside={<span>{TIMETABLE.length} periods</span>}
          />
          <ol className="border-y border-border divide-y divide-border/60">
            {TIMETABLE.map((slot) => {
              const isNow = slot.state === "now";
              const isDone = slot.state === "done";
              return (
                <li
                  key={slot.time}
                  className={cn(
                    "grid grid-cols-[110px_1fr_auto] items-center gap-4 px-1 py-3 text-sm",
                    isDone && "opacity-60",
                  )}
                >
                  <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground tabular-nums">
                    {slot.time}
                  </span>
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "h-5 w-[2px]",
                        isNow ? "bg-foreground" : isDone ? "bg-foreground/30" : "bg-border",
                      )}
                    />
                    <div>
                      <p className={cn("font-medium leading-tight", isDone && "line-through")}>
                        {slot.subject}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{slot.className}</p>
                    </div>
                  </div>
                  {isNow ? (
                    <StatusDot tone="success">Now</StatusDot>
                  ) : isDone ? (
                    <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      Done
                    </span>
                  ) : (
                    <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      Up next
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        <section>
          <SectionHeading
            eyebrow="Attendance"
            title="Today's roll call"
            aside={<span>{ATTENDANCE.length} classes</span>}
          />
          <ul className="border-y border-border divide-y divide-border/60">
            {ATTENDANCE.map((r) => {
              const total = r.present + r.absent + r.late || 1;
              const pPct = (r.present / total) * 100;
              const lPct = (r.late / total) * 100;
              const aPct = (r.absent / total) * 100;
              return (
                <li
                  key={r.className}
                  className="grid grid-cols-[44px_1fr_auto] items-center gap-4 px-1 py-3 text-xs tabular-nums"
                >
                  <span className="font-medium">{r.className}</span>
                  <div className="flex h-[6px] w-full overflow-hidden bg-foreground/10">
                    <div className="h-full bg-success" style={{ width: `${pPct}%` }} />
                    <div className="h-full bg-warning" style={{ width: `${lPct}%` }} />
                    <div className="h-full bg-danger" style={{ width: `${aPct}%` }} />
                  </div>
                  <span className="flex items-center gap-3 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-success" />
                      {r.present}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-warning" />
                      {r.late}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-danger" />
                      {r.absent}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
