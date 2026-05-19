"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Plus } from "lucide-react";

import {
  FillBar,
  GhostButton,
  InkButton,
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

interface Bulk {
  classes: SchoolClass[];
  subjects: Subject[];
  students: Student[];
}

function useBulk() {
  return useQuery<Bulk>({
    queryKey: ["dos", "classes-subjects-bulk"],
    queryFn: async () => {
      const [classes, subjects, students] = await Promise.all([
        api.get<Page<SchoolClass>>("/classes", { params: { page: 1, limit: 100 } }),
        api.get<Page<Subject>>("/subjects", { params: { page: 1, limit: 1000 } }),
        api.get<Page<Student>>("/students", { params: { page: 1, limit: 500 } }),
      ]);
      return {
        classes: classes.data.data,
        subjects: subjects.data.data,
        students: students.data.data,
      };
    },
  });
}

export default function DOSClassesSubjects() {
  const { data, isLoading } = useBulk();
  const [selectedClass, setSelectedClass] = React.useState<string | null>(null);

  if (isLoading || !data) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const sortedClasses = [...data.classes].sort((a, b) => a.level - b.level);
  const activeClassId = selectedClass ?? sortedClasses[0]?.id;
  const activeClass = sortedClasses.find((c) => c.id === activeClassId);
  const classSubjects = data.subjects.filter((s) => s.class_id === activeClassId);
  const enrolled = data.students.filter((s) => s.class_id === activeClassId && s.is_active).length;

  const totalSubjects = data.subjects.length;
  const subjectsPerClass = data.classes.length > 0
    ? Math.round(totalSubjects / data.classes.length)
    : 0;
  const distinctSubjects = new Set(data.subjects.map((s) => s.name)).size;

  return (
    <div>
      <PageIntro
        eyebrow="DOS · Setup"
        title="Classes & subjects"
        subtitle="The skeleton of the school — which classes exist and what each one teaches."
        actions={
          <>
            <GhostButton>Bulk import</GhostButton>
            <InkButton>
              <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
              New subject
            </InkButton>
          </>
        }
      />

      <PulseStrip>
        <PulseCell label="Classes">
          <Stat value={data.classes.length} />
          <Sub>P1 – S6</Sub>
        </PulseCell>
        <PulseCell label="Subjects">
          <Stat value={totalSubjects} />
          <Sub>{distinctSubjects} distinct titles</Sub>
        </PulseCell>
        <PulseCell label="Avg per class">
          <Stat value={subjectsPerClass} />
          <Sub>subjects each</Sub>
        </PulseCell>
        <PulseCell label="Inactive">
          <Stat value={data.subjects.filter((s) => !s.is_active).length} />
          <Sub>not currently taught</Sub>
        </PulseCell>
      </PulseStrip>

      <section>
        <SectionHeading
          eyebrow="Detail"
          title="Subjects by class"
          aside={<span>click a class to inspect</span>}
        />

        <div className="grid gap-px bg-border md:grid-cols-[260px_1fr]">
          {/* Class list */}
          <ul className="bg-background">
            {sortedClasses.map((c) => {
              const subCount = data.subjects.filter((s) => s.class_id === c.id).length;
              const enrolledCount = data.students.filter((s) => s.class_id === c.id && s.is_active).length;
              const isActive = c.id === activeClassId;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedClass(c.id)}
                    className={cn(
                      "flex w-full items-center justify-between border-b border-border/60 px-4 py-3 text-left text-sm transition-colors last:border-b-0",
                      isActive ? "bg-accent/60" : "hover:bg-accent/40",
                    )}
                  >
                    <div>
                      <p className="font-medium">{c.name}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                        {enrolledCount}/{c.capacity} students · {subCount} subjects
                      </p>
                    </div>
                    {isActive ? <ChevronRight className="h-3.5 w-3.5" /> : null}
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Subject detail */}
          <div className="bg-background p-6">
            {activeClass ? (
              <>
                <div className="flex items-end justify-between border-b border-border pb-4">
                  <div>
                    <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                      Level {activeClass.level} · capacity {activeClass.capacity}
                    </p>
                    <h3 className="mt-1 text-2xl font-medium tracking-tight">{activeClass.name}</h3>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="text-xl font-medium">{classSubjects.length}</p>
                    <p className="text-xs text-muted-foreground">subjects offered</p>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-baseline justify-between text-xs tabular-nums">
                    <span className="text-muted-foreground">Enrolment</span>
                    <span>{enrolled}/{activeClass.capacity}</span>
                  </div>
                  <div className="mt-2">
                    <FillBar value={enrolled} max={activeClass.capacity} />
                  </div>
                </div>

                <div className="mt-6">
                  <p className="mb-3 text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    Subjects
                  </p>
                  {classSubjects.length === 0 ? (
                    <p className="border-y border-border py-8 text-center text-sm text-muted-foreground">
                      No subjects yet for this class.
                    </p>
                  ) : (
                    <ul className="border-y border-border divide-y divide-border/60">
                      {classSubjects.map((s) => (
                        <li
                          key={s.id}
                          className="flex items-center justify-between px-1 py-2.5 text-sm"
                        >
                          <div>
                            <p className="font-medium leading-tight">{s.name}</p>
                            <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                              {s.code}
                            </p>
                          </div>
                          <StatusDot tone={s.is_active ? "success" : "neutral"}>
                            {s.is_active ? "Active" : "Inactive"}
                          </StatusDot>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No class selected.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
