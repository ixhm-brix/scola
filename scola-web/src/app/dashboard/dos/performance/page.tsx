"use client";

import { useQuery } from "@tanstack/react-query";

import {
  Donut,
  GhostButton,
  Monogram,
  PageIntro,
  PulseCell,
  PulseStrip,
  SectionHeading,
  Stat,
  StatusDot,
  Sub,
} from "@/components/shared/editorial";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Page, SchoolClass, Student, Subject } from "@/types";

interface Grade {
  id: string;
  student_id: string;
  subject_id: string;
  term_id: string;
  score: string;
  grade_type: string;
}

interface Bulk {
  grades: Grade[];
  students: Student[];
  classes: SchoolClass[];
  subjects: Subject[];
}

function useBulk() {
  return useQuery<Bulk>({
    queryKey: ["dos", "performance-bulk"],
    queryFn: async () => {
      const [grades, students, classes, subjects] = await Promise.all([
        api.get<Page<Grade>>("/grades", { params: { page: 1, limit: 2000 } }),
        api.get<Page<Student>>("/students", { params: { page: 1, limit: 500 } }),
        api.get<Page<SchoolClass>>("/classes", { params: { page: 1, limit: 100 } }),
        api.get<Page<Subject>>("/subjects", { params: { page: 1, limit: 1000 } }),
      ]);
      return {
        grades: grades.data.data,
        students: students.data.data,
        classes: classes.data.data,
        subjects: subjects.data.data,
      };
    },
  });
}

function bandFromAverage(avg: number): "success" | "warning" | "danger" {
  if (avg >= 70) return "success";
  if (avg >= 50) return "warning";
  return "danger";
}

export default function DOSPerformancePage() {
  const { data, isLoading } = useBulk();
  if (isLoading || !data) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const scores = data.grades.map((g) => Number(g.score));
  const schoolAvg =
    scores.length > 0 ? Math.round(scores.reduce((s, n) => s + n, 0) / scores.length) : 0;
  const passing = scores.filter((s) => s >= 50).length;
  const passingPct = scores.length > 0 ? Math.round((passing / scores.length) * 100) : 0;
  const distinction = scores.filter((s) => s >= 80).length;

  // By class
  const classMap = new Map(data.classes.map((c) => [c.id, c]));
  const studentClass = new Map(data.students.map((s) => [s.id, s.class_id]));
  const byClass: Record<string, { name: string; scores: number[]; level: number }> = {};
  for (const g of data.grades) {
    const cid = studentClass.get(g.student_id);
    if (!cid) continue;
    const cls = classMap.get(cid);
    if (!cls) continue;
    if (!byClass[cls.name]) byClass[cls.name] = { name: cls.name, scores: [], level: cls.level };
    byClass[cls.name].scores.push(Number(g.score));
  }
  const classRows = Object.values(byClass)
    .map((c) => ({
      name: c.name,
      level: c.level,
      avg: c.scores.length ? Math.round(c.scores.reduce((s, n) => s + n, 0) / c.scores.length) : 0,
      count: c.scores.length,
    }))
    .sort((a, b) => a.level - b.level);

  // Top students
  const byStudent: Record<string, { scores: number[]; student: Student | undefined }> = {};
  for (const g of data.grades) {
    const s = data.students.find((x) => x.id === g.student_id);
    if (!byStudent[g.student_id]) byStudent[g.student_id] = { scores: [], student: s };
    byStudent[g.student_id].scores.push(Number(g.score));
  }
  const topStudents = Object.values(byStudent)
    .filter((x) => x.student && x.scores.length > 0)
    .map((x) => ({
      student: x.student!,
      avg: Math.round(x.scores.reduce((s, n) => s + n, 0) / x.scores.length),
    }))
    .sort((a, b) => b.avg - a.avg)
    .slice(0, 5);

  return (
    <div>
      <PageIntro
        eyebrow="DOS · Academics"
        title="Performance"
        subtitle="How the school is doing on assessments — by class and by student."
        actions={<GhostButton>Export</GhostButton>}
      />

      <PulseStrip>
        <PulseCell label="School average">
          <div className="flex items-center gap-3">
            <Donut value={schoolAvg} />
            <div>
              <Stat value={`${schoolAvg}%`} small />
              <Sub>across all assessments</Sub>
            </div>
          </div>
        </PulseCell>
        <PulseCell label="Pass rate">
          <Stat value={`${passingPct}%`} small />
          <Sub>scoring ≥ 50</Sub>
        </PulseCell>
        <PulseCell label="Distinctions">
          <Stat value={distinction} />
          <Sub>scores ≥ 80</Sub>
        </PulseCell>
        <PulseCell label="Assessments">
          <Stat value={scores.length} />
          <Sub>graded this term</Sub>
        </PulseCell>
      </PulseStrip>

      <div className="grid gap-10 lg:grid-cols-2">
        <section>
          <SectionHeading eyebrow="By class" title="Class averages" />
          {classRows.length === 0 ? (
            <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
              No grades recorded yet.
            </p>
          ) : (
            <ul className="border-y border-border divide-y divide-border/60">
              {classRows.map((r) => (
                <li
                  key={r.name}
                  className="grid grid-cols-[60px_1fr_auto] items-center gap-4 px-1 py-2.5 text-xs tabular-nums"
                >
                  <span className="font-medium">{r.name}</span>
                  <div className="h-[6px] w-full bg-foreground/10">
                    <div
                      className={cn(
                        "h-full",
                        r.avg >= 70 ? "bg-success" : r.avg >= 50 ? "bg-foreground/80" : "bg-danger",
                      )}
                      style={{ width: `${Math.min(100, r.avg)}%` }}
                    />
                  </div>
                  <span className="text-right">
                    <span className="font-medium">{r.avg}%</span>
                    <span className="ml-2 text-muted-foreground">{r.count} grades</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <SectionHeading eyebrow="People" title="Top students" />
          {topStudents.length === 0 ? (
            <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
              No data yet.
            </p>
          ) : (
            <ul className="border-y border-border divide-y divide-border/60">
              {topStudents.map((t) => (
                <li key={t.student.id} className="flex items-center gap-3 px-1 py-3">
                  <Monogram first={t.student.first_name} last={t.student.last_name} />
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-medium leading-tight">
                      {t.student.first_name} {t.student.last_name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {t.student.reg_number}
                    </p>
                  </div>
                  <StatusDot tone={bandFromAverage(t.avg)}>{t.avg}%</StatusDot>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
