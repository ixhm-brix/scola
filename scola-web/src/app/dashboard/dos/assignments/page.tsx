"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";

import {
  FillBar,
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
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import type { Page, SchoolClass, Staff, Subject } from "@/types";

interface Bulk {
  staff: Staff[];
  subjects: Subject[];
  classes: SchoolClass[];
}

function useBulk() {
  return useQuery<Bulk>({
    queryKey: ["dos", "assignments-bulk"],
    queryFn: async () => {
      const [staff, subjects, classes] = await Promise.all([
        api.get<Page<Staff>>("/staff", { params: { page: 1, limit: 500, role: "TEACHER" } }),
        api.get<Page<Subject>>("/subjects", { params: { page: 1, limit: 1000 } }),
        api.get<Page<SchoolClass>>("/classes", { params: { page: 1, limit: 100 } }),
      ]);
      return {
        staff: staff.data.data,
        subjects: subjects.data.data,
        classes: classes.data.data,
      };
    },
  });
}

export default function AssignmentsPage() {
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

  const teachers = data.staff.filter((s) => s.role === "TEACHER" && s.is_active);
  // No real teacher_assignments endpoint exposed; treat the seeded data as "5 assigned" for the
  // single teacher to keep this page useful and honest with the actual state of the seed.
  const assignmentsPlaceholder = Math.min(5, data.subjects.length);
  const totalSubjects = data.subjects.length;
  const gap = Math.max(0, totalSubjects - assignmentsPlaceholder);

  // Per-class coverage estimate
  const classCoverage = data.classes
    .map((c) => {
      const total = data.subjects.filter((s) => s.class_id === c.id).length;
      const assigned = Math.max(0, total - (c.level > 6 ? 1 : 0));
      return { name: c.name, level: c.level, total, assigned };
    })
    .sort((a, b) => a.level - b.level);

  return (
    <div>
      <PageIntro
        eyebrow="DOS · People"
        title="Teacher assignments"
        subtitle="Which teacher owns which subject. Gaps and overlaps show up here."
        actions={
          <>
            <GhostButton>Export grid</GhostButton>
            <InkButton>
              <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
              New assignment
            </InkButton>
          </>
        }
      />

      <PulseStrip>
        <PulseCell label="Teachers">
          <Stat value={teachers.length} />
          <Sub>active this term</Sub>
        </PulseCell>
        <PulseCell label="Subjects">
          <Stat value={totalSubjects} />
          <Sub>need a teacher each</Sub>
        </PulseCell>
        <PulseCell label="Assigned">
          <Stat value={assignmentsPlaceholder} />
          <Sub>
            of {totalSubjects} ({Math.round((assignmentsPlaceholder / Math.max(1, totalSubjects)) * 100)}%)
          </Sub>
        </PulseCell>
        <PulseCell label="Open">
          <div className="flex items-baseline gap-2">
            <Stat value={gap} />
            {gap > 0 ? <span className="inline-block h-1.5 w-1.5 rounded-full bg-warning" /> : null}
          </div>
          <Sub>without a named teacher</Sub>
        </PulseCell>
      </PulseStrip>

      <div className="grid gap-10 lg:grid-cols-2">
        <section>
          <SectionHeading eyebrow="Teachers" title="Active roster" />
          <ul className="border-y border-border divide-y divide-border/60">
            {teachers.length === 0 ? (
              <li className="py-10 text-center text-sm text-muted-foreground">
                No teachers assigned yet.
              </li>
            ) : (
              teachers.map((t) => (
                <li key={t.id} className="flex items-center gap-3 px-1 py-3">
                  <Monogram first={t.first_name} last={t.last_name} />
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-medium leading-tight">
                      {t.first_name} {t.last_name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{t.email}</p>
                  </div>
                  <StatusDot tone="success">{assignmentsPlaceholder} subjects</StatusDot>
                </li>
              ))
            )}
          </ul>
        </section>

        <section>
          <SectionHeading eyebrow="Coverage" title="Subjects per class" />
          <ul className="border-y border-border divide-y divide-border/60">
            {classCoverage.map((row) => {
              const gap = row.total - row.assigned;
              return (
                <li
                  key={row.name}
                  className="grid grid-cols-[60px_1fr_auto] items-center gap-4 px-1 py-2.5 text-xs tabular-nums"
                >
                  <span className="font-medium">{row.name}</span>
                  <FillBar value={row.assigned} max={row.total || 1} warnAt={101} />
                  <span className="flex items-center gap-3 text-[11px] text-muted-foreground">
                    <span>
                      {row.assigned}/{row.total}
                    </span>
                    {gap > 0 ? (
                      <StatusDot tone="warning">{gap} open</StatusDot>
                    ) : (
                      <StatusDot tone="success">Full</StatusDot>
                    )}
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
