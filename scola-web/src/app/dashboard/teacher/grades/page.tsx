"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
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
import { cn } from "@/lib/utils";
import type { Page, SchoolClass, Student, Subject } from "@/types";

type GradeType = "CAT1" | "CAT2" | "EXAM" | "FINAL";

interface Term {
  id: string;
  number: number;
  is_current: boolean;
}

interface Bulk {
  classes: SchoolClass[];
  students: Student[];
  subjects: Subject[];
  terms: Term[];
}

function useBulk() {
  return useQuery<Bulk>({
    queryKey: ["teacher", "grades-bulk"],
    queryFn: async () => {
      const [classes, students, subjects, terms] = await Promise.all([
        api.get<Page<SchoolClass>>("/classes", { params: { page: 1, limit: 100 } }),
        api.get<Page<Student>>("/students", { params: { page: 1, limit: 500 } }),
        api.get<Page<Subject>>("/subjects", { params: { page: 1, limit: 1000 } }),
        api.get<Page<Term>>("/terms", { params: { page: 1, limit: 20 } }),
      ]);
      return {
        classes: classes.data.data,
        students: students.data.data,
        subjects: subjects.data.data,
        terms: terms.data.data,
      };
    },
  });
}

function band(score: number): "success" | "warning" | "danger" | "neutral" {
  if (Number.isNaN(score)) return "neutral";
  if (score >= 70) return "success";
  if (score >= 50) return "warning";
  return "danger";
}

export default function TeacherGradesPage() {
  const { data, isLoading } = useBulk();
  const [classId, setClassId] = React.useState<string>("");
  const [subjectId, setSubjectId] = React.useState<string>("");
  const [gradeType, setGradeType] = React.useState<GradeType>("CAT1");
  const [scores, setScores] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    if (!classId && data?.classes.length) setClassId(data.classes[0].id);
  }, [data, classId]);

  React.useEffect(() => {
    if (!data) return;
    const subs = data.subjects.filter((s) => s.class_id === classId);
    if (subs.length > 0 && !subs.find((s) => s.id === subjectId)) {
      setSubjectId(subs[0].id);
    }
  }, [classId, data, subjectId]);

  if (isLoading || !data) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const currentTerm = data.terms.find((t) => t.is_current) ?? data.terms[0];
  const roster = data.students
    .filter((s) => s.is_active && s.class_id === classId)
    .sort((a, b) => a.last_name.localeCompare(b.last_name));
  const subjects = data.subjects.filter((s) => s.class_id === classId);

  const entered = roster.filter((s) => scores[s.id]?.trim()).length;
  const numericScores = roster
    .map((s) => Number(scores[s.id]))
    .filter((n) => !Number.isNaN(n));
  const avg = numericScores.length > 0 ? Math.round(numericScores.reduce((a, b) => a + b, 0) / numericScores.length) : 0;
  const passing = numericScores.filter((n) => n >= 50).length;

  async function save() {
    if (!currentTerm || !subjectId) {
      toast.error("Pick subject and term");
      return;
    }
    const toSave = roster.filter((s) => scores[s.id]?.trim());
    let saved = 0;
    try {
      await Promise.all(
        toSave.map(async (s) => {
          const n = Number(scores[s.id]);
          if (Number.isNaN(n)) return;
          await api.post("/grades", {
            student_id: s.id,
            subject_id: subjectId,
            term_id: currentTerm.id,
            score: n,
            grade_type: gradeType,
          });
          saved++;
        }),
      );
      toast.success(`Saved ${saved} grades`);
    } catch {
      toast.error(`Saved ${saved}/${toSave.length} — some failed`);
    }
  }

  return (
    <div>
      <PageIntro
        eyebrow="Teacher · Assessment"
        title="Grades"
        subtitle="Record scores out of 100 for a class. Save when you're done."
        actions={
          <>
            <GhostButton onClick={() => setScores({})}>Clear</GhostButton>
            <InkButton onClick={save}>Save grades</InkButton>
          </>
        }
      />

      <PulseStrip>
        <PulseCell label="Students">
          <Stat value={roster.length} />
          <Sub>in class</Sub>
        </PulseCell>
        <PulseCell label="Entered">
          <Stat value={entered} />
          <Sub>of {roster.length}</Sub>
        </PulseCell>
        <PulseCell label="Class average">
          <Stat value={`${avg}%`} small />
          <Sub>of entered scores</Sub>
        </PulseCell>
        <PulseCell label="Passing">
          <Stat value={passing} />
          <Sub>scored ≥ 50</Sub>
        </PulseCell>
      </PulseStrip>

      <section>
        <SectionHeading
          eyebrow="Gradebook"
          title="Score entry"
          aside={
            <div className="flex items-center gap-2">
              <Select value={classId} onValueChange={setClassId}>
                <SelectTrigger className="h-9 w-[110px]">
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
              <Select value={subjectId} onValueChange={setSubjectId}>
                <SelectTrigger className="h-9 w-[140px]">
                  <SelectValue placeholder="Subject" />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={gradeType} onValueChange={(v) => setGradeType(v as GradeType)}>
                <SelectTrigger className="h-9 w-[100px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CAT1">CAT 1</SelectItem>
                  <SelectItem value="CAT2">CAT 2</SelectItem>
                  <SelectItem value="EXAM">Exam</SelectItem>
                  <SelectItem value="FINAL">Final</SelectItem>
                </SelectContent>
              </Select>
            </div>
          }
        />

        {roster.length === 0 ? (
          <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
            No students in this class.
          </p>
        ) : (
          <ul className="border-y border-border divide-y divide-border/60">
            {roster.map((s) => {
              const v = scores[s.id] ?? "";
              const n = Number(v);
              return (
                <li key={s.id} className="flex items-center gap-3 px-1 py-3">
                  <Monogram first={s.first_name} last={s.last_name} />
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-medium leading-tight">
                      {s.first_name} {s.last_name}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                      {s.reg_number}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={v}
                      onChange={(e) => setScores({ ...scores, [s.id]: e.target.value })}
                      placeholder="—"
                      className={cn(
                        "h-9 w-20 border border-input bg-background px-2 text-right text-sm tabular-nums",
                        "focus:outline-none focus:ring-2 focus:ring-ring",
                      )}
                    />
                    <span className="w-12 text-right text-xs text-muted-foreground">/ 100</span>
                    {v.trim() && !Number.isNaN(n) ? (
                      <StatusDot tone={band(n)}>
                        {n >= 70 ? "Pass" : n >= 50 ? "Fair" : "Below"}
                      </StatusDot>
                    ) : (
                      <span className="w-16 text-xs text-muted-foreground">Pending</span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
