"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Printer, Send } from "lucide-react";
import { toast } from "sonner";

import {
  GhostButton,
  InkButton,
  Monogram,
  PageIntro,
  PulseCell,
  PulseStrip,
  SectionHeading,
  Stat,
  StatusDot,
  Sub,
} from "@/components/shared/editorial";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import type { Page, SchoolClass, Student } from "@/types";

interface GradeRow {
  id: string;
  student_id: string;
  subject_id: string;
  term_id: string;
  score: string;
  grade_type: "CAT1" | "CAT2" | "EXAM" | "FINAL";
}

interface Bulk {
  classes: SchoolClass[];
  students: Student[];
  grades: GradeRow[];
}

function useBulk() {
  return useQuery<Bulk>({
    queryKey: ["teacher", "report-cards-bulk"],
    queryFn: async () => {
      const [classes, students, grades] = await Promise.all([
        api.get<Page<SchoolClass>>("/classes", { params: { page: 1, limit: 100 } }),
        api.get<Page<Student>>("/students", { params: { page: 1, limit: 500 } }),
        api.get<Page<GradeRow>>("/grades", { params: { page: 1, limit: 2000 } }),
      ]);
      return {
        classes: classes.data.data,
        students: students.data.data,
        grades: grades.data.data,
      };
    },
  });
}

function band(avg: number): { label: string; tone: "success" | "warning" | "danger" | "neutral" } {
  if (avg >= 80) return { label: "Distinction", tone: "success" };
  if (avg >= 70) return { label: "Credit", tone: "success" };
  if (avg >= 50) return { label: "Pass", tone: "warning" };
  if (avg > 0) return { label: "Below", tone: "danger" };
  return { label: "No data", tone: "neutral" };
}

export default function ReportCardsPage() {
  const { data, isLoading } = useBulk();
  const [classId, setClassId] = React.useState<string>("");

  React.useEffect(() => {
    if (!classId && data?.classes.length) setClassId(data.classes[0].id);
  }, [data, classId]);

  if (isLoading || !data) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const roster = data.students
    .filter((s) => s.is_active && s.class_id === classId)
    .sort((a, b) => a.last_name.localeCompare(b.last_name));

  // Average per student (across all their grades)
  const studentAvg = new Map<string, number>();
  const studentCount = new Map<string, number>();
  for (const g of data.grades) {
    const cur = studentAvg.get(g.student_id) ?? 0;
    studentAvg.set(g.student_id, cur + Number(g.score));
    studentCount.set(g.student_id, (studentCount.get(g.student_id) ?? 0) + 1);
  }
  const rows = roster.map((s) => {
    const sum = studentAvg.get(s.id) ?? 0;
    const count = studentCount.get(s.id) ?? 0;
    const avg = count > 0 ? Math.round(sum / count) : 0;
    return { ...s, avg, hasGrades: count > 0 };
  });

  const ready = rows.filter((r) => r.hasGrades).length;
  const pending = rows.filter((r) => !r.hasGrades).length;
  const classAvg =
    rows.filter((r) => r.hasGrades).length > 0
      ? Math.round(
          rows.filter((r) => r.hasGrades).reduce((s, r) => s + r.avg, 0) /
            rows.filter((r) => r.hasGrades).length,
        )
      : 0;

  return (
    <div>
      <PageIntro
        eyebrow="Teacher · End of term"
        title="Report cards"
        subtitle="Generate, print or email term reports — one per student."
        actions={
          <>
            <GhostButton onClick={() => toast.success("Generating PDF bundle…")}>
              <Printer className="h-3.5 w-3.5" />
              Print all
            </GhostButton>
            <InkButton onClick={() => toast.success("Reports queued to parents")}>
              <Send className="h-3.5 w-3.5" />
              Email all
            </InkButton>
          </>
        }
      />

      <PulseStrip>
        <PulseCell label="Students">
          <Stat value={rows.length} />
          <Sub>in class</Sub>
        </PulseCell>
        <PulseCell label="Ready">
          <Stat value={ready} />
          <Sub>have grades on file</Sub>
        </PulseCell>
        <PulseCell label="Pending">
          <div className="flex items-baseline gap-2">
            <Stat value={pending} />
            {pending > 0 ? <span className="inline-block h-1.5 w-1.5 rounded-full bg-warning" /> : null}
          </div>
          <Sub>no grades yet</Sub>
        </PulseCell>
        <PulseCell label="Class average">
          <Stat value={`${classAvg}%`} small />
          <Sub>across {ready} cards</Sub>
        </PulseCell>
      </PulseStrip>

      <section>
        <SectionHeading
          eyebrow="Roster"
          title={`${rows.length} students`}
          aside={
            <Select value={classId} onValueChange={setClassId}>
              <SelectTrigger className="h-9 w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {data.classes.sort((a, b) => a.level - b.level).map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          }
        />

        {rows.length === 0 ? (
          <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
            No students in this class.
          </p>
        ) : (
          <ul className="border-y border-border divide-y divide-border/60">
            {rows.map((r) => {
              const b = band(r.avg);
              return (
                <li key={r.id} className="flex items-center gap-3 px-1 py-3">
                  <Monogram first={r.first_name} last={r.last_name} />
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-medium leading-tight">
                      {r.first_name} {r.last_name}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                      {r.reg_number}
                    </p>
                  </div>
                  <span className="text-sm font-medium tabular-nums">
                    {r.hasGrades ? `${r.avg}%` : "—"}
                  </span>
                  <StatusDot tone={b.tone}>{b.label}</StatusDot>
                  <GhostButton
                    onClick={() => toast.success(`Preview report card for ${r.first_name}`)}
                    className="h-8 text-xs"
                  >
                    Preview
                  </GhostButton>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
