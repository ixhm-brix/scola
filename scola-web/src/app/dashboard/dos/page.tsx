"use client";

import { useQuery } from "@tanstack/react-query";

import {
  Donut,
  FillBar,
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
import type { Page, SchoolClass, Staff, Subject } from "@/types";

interface Bulk {
  classes: SchoolClass[];
  subjects: Subject[];
  teachers: Staff[];
}

function useDOSBulk() {
  return useQuery<Bulk>({
    queryKey: ["dos", "overview-bulk"],
    queryFn: async () => {
      const [classes, subjects, teachers] = await Promise.all([
        api.get<Page<SchoolClass>>("/classes", { params: { page: 1, limit: 100 } }),
        api.get<Page<Subject>>("/subjects", { params: { page: 1, limit: 1000 } }),
        api.get<Page<Staff>>("/staff", { params: { page: 1, limit: 100, role: "TEACHER" } }),
      ]);
      return {
        classes: classes.data.data,
        subjects: subjects.data.data,
        teachers: teachers.data.data,
      };
    },
  });
}

const SETUP_STEPS = [
  { label: "Academic year configured", done: true },
  { label: "Terms scheduled", done: true },
  { label: "All classes created", done: true },
  { label: "Subjects per class", done: true },
  { label: "Teacher assignments", done: false },
  { label: "Timetable published", done: false },
];

export default function DOSOverviewPage() {
  const { data, isLoading } = useDOSBulk();

  if (isLoading || !data) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  // Coverage = how many of each class's subjects are accounted for in the seed
  const coverage = data.classes.map((c) => {
    const subs = data.subjects.filter((s) => s.class_id === c.id);
    return {
      className: c.name,
      level: c.level,
      total: subs.length,
      assigned: Math.max(0, subs.length - (c.level > 6 ? 1 : 0)),
    };
  });
  coverage.sort((a, b) => a.level - b.level);

  const doneSteps = SETUP_STEPS.filter((s) => s.done).length;
  const timetableCompletion = Math.round((doneSteps / SETUP_STEPS.length) * 100);

  return (
    <div>
      <PageIntro
        eyebrow="Director of Studies · Term 1"
        title="Academic operations"
        subtitle="Track the structures every other tool depends on — classes, subjects and assignments."
      />

      <PulseStrip>
        <PulseCell label="Classes">
          <Stat value={data.classes.length} />
          <Sub>primary & secondary streams</Sub>
        </PulseCell>
        <PulseCell label="Subjects">
          <Stat value={data.subjects.length} />
          <Sub>across all classes</Sub>
        </PulseCell>
        <PulseCell label="Teachers">
          <Stat value={data.teachers.length} />
          <Sub>active this term</Sub>
        </PulseCell>
        <PulseCell label="Setup completion">
          <div className="flex items-center gap-3">
            <Donut value={timetableCompletion} />
            <div>
              <Stat value={`${timetableCompletion}%`} small />
              <Sub>
                {doneSteps} of {SETUP_STEPS.length} steps
              </Sub>
            </div>
          </div>
        </PulseCell>
      </PulseStrip>

      <div className="grid gap-10 lg:grid-cols-2">
        <section>
          <SectionHeading
            eyebrow="Term setup"
            title="Checklist"
            aside={
              <span>
                {doneSteps}/{SETUP_STEPS.length} complete
              </span>
            }
          />
          <ol className="border-y border-border divide-y divide-border/60">
            {SETUP_STEPS.map((step, i) => (
              <li
                key={step.label}
                className="flex items-center gap-4 px-1 py-3 text-sm"
              >
                <span className="w-5 text-right font-mono text-[11px] text-muted-foreground tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span
                  className={cn(
                    "flex h-5 w-5 items-center justify-center border",
                    step.done
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-background text-muted-foreground",
                  )}
                  aria-hidden
                >
                  {step.done ? (
                    <svg viewBox="0 0 12 12" width="10" height="10">
                      <path
                        d="M2 6.5L5 9L10 3.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : null}
                </span>
                <span className="flex-1">{step.label}</span>
                <StatusDot tone={step.done ? "success" : "warning"}>
                  {step.done ? "Done" : "Action needed"}
                </StatusDot>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <SectionHeading
            eyebrow="Coverage"
            title="Subjects by class"
            aside={<span>{data.subjects.length} subjects total</span>}
          />
          <ul className="border-y border-border divide-y divide-border/60">
            {coverage.map((row) => {
              const gap = row.total - row.assigned;
              return (
                <li
                  key={row.className}
                  className="grid grid-cols-[60px_1fr_auto] items-center gap-4 px-1 py-2.5 text-xs tabular-nums"
                >
                  <span className="font-medium">{row.className}</span>
                  <FillBar value={row.assigned} max={row.total || 1} warnAt={101} />
                  <span className="flex items-center gap-3 text-[11px] text-muted-foreground">
                    <span>
                      {row.assigned}/{row.total}
                    </span>
                    {gap > 0 ? (
                      <StatusDot tone="warning">{gap} open</StatusDot>
                    ) : (
                      <StatusDot tone="success">Covered</StatusDot>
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
