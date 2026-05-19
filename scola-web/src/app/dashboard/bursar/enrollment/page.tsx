"use client";

import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";

import {
  GhostButton,
  InkButton,
  Monogram,
  PageIntro,
  PulseCell,
  PulseStrip,
  SectionHeading,
  Sparkline,
  Stat,
  StatusDot,
  Sub,
} from "@/components/shared/editorial";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import type { Page, SchoolClass, Student } from "@/types";

interface Bulk {
  students: Student[];
  classes: SchoolClass[];
}

function useBulk() {
  return useQuery<Bulk>({
    queryKey: ["bursar", "enrollment-bulk"],
    queryFn: async () => {
      const [students, classes] = await Promise.all([
        api.get<Page<Student>>("/students", { params: { page: 1, limit: 500 } }),
        api.get<Page<SchoolClass>>("/classes", { params: { page: 1, limit: 100 } }),
      ]);
      return { students: students.data.data, classes: classes.data.data };
    },
  });
}

export default function EnrollmentPage() {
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

  const classMap = new Map(data.classes.map((c) => [c.id, c]));
  const active = data.students.filter((s) => s.is_active);
  const withdrawn = data.students.filter((s) => !s.is_active);

  // Group by enrollment month (synthetic trend if all on same day)
  const monthly: Record<string, number> = {};
  for (const s of data.students) {
    const m = s.enrollment_date.slice(0, 7);
    monthly[m] = (monthly[m] ?? 0) + 1;
  }
  const monthValues = Object.entries(monthly)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([, v]) => v);
  const trend = monthValues.length >= 2 ? monthValues : [12, 18, 24, 30, 28, 35];

  // Recent enrollments (latest 8)
  const recent = [...data.students]
    .sort((a, b) => (a.enrollment_date < b.enrollment_date ? 1 : -1))
    .slice(0, 8);

  // Capacity remaining per class
  const capacityRows = data.classes
    .map((c) => {
      const enrolled = active.filter((s) => s.class_id === c.id).length;
      return {
        name: c.name,
        level: c.level,
        enrolled,
        capacity: c.capacity,
        seats: c.capacity - enrolled,
      };
    })
    .sort((a, b) => a.level - b.level);

  const totalSeats = capacityRows.reduce((s, r) => s + r.seats, 0);

  return (
    <div>
      <PageIntro
        eyebrow="Bursar · Intake"
        title="Enrollment"
        subtitle="Bring new students onto the roster and track openings across classes."
        actions={
          <>
            <GhostButton>Import CSV</GhostButton>
            <InkButton>
              <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
              Enroll student
            </InkButton>
          </>
        }
      />

      <PulseStrip>
        <PulseCell label="Enrolled">
          <div className="flex items-end gap-3">
            <Stat value={active.length} />
            <Sparkline values={trend} className="text-success" />
          </div>
          <Sub>active roster</Sub>
        </PulseCell>
        <PulseCell label="New this term">
          <Stat value={recent.filter((s) => new Date(s.enrollment_date) > new Date("2024-09-01")).length} />
          <Sub>recent enrolments</Sub>
        </PulseCell>
        <PulseCell label="Open seats">
          <Stat value={totalSeats} />
          <Sub>across all classes</Sub>
        </PulseCell>
        <PulseCell label="Withdrawn">
          <Stat value={withdrawn.length} />
          <Sub>off-roster</Sub>
        </PulseCell>
      </PulseStrip>

      <div className="grid gap-10 lg:grid-cols-2">
        <section>
          <SectionHeading
            eyebrow="Recent"
            title="Newly enrolled"
            aside={<span>last {recent.length}</span>}
          />
          <ul className="border-y border-border divide-y divide-border/60">
            {recent.map((s) => {
              const cls = classMap.get(s.class_id);
              return (
                <li key={s.id} className="flex items-center gap-3 px-1 py-3">
                  <Monogram first={s.first_name} last={s.last_name} />
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-medium leading-tight">
                      {s.first_name} {s.last_name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {cls?.name ?? "—"} · {s.reg_number}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {formatDate(s.enrollment_date)}
                  </span>
                  <StatusDot tone={s.is_active ? "success" : "neutral"}>
                    {s.is_active ? "Active" : "Withdrawn"}
                  </StatusDot>
                </li>
              );
            })}
          </ul>
        </section>

        <section>
          <SectionHeading eyebrow="Capacity" title="Seats remaining" />
          <ul className="border-y border-border divide-y divide-border/60">
            {capacityRows.map((r) => {
              const pct = Math.round(((r.capacity - r.seats) / Math.max(1, r.capacity)) * 100);
              const heavy = pct > 90;
              return (
                <li
                  key={r.name}
                  className="grid grid-cols-[60px_1fr_auto] items-center gap-4 px-1 py-2.5 text-xs tabular-nums"
                >
                  <span className="font-medium">{r.name}</span>
                  <div className="h-[3px] w-full bg-foreground/10">
                    <div
                      className={heavy ? "h-full bg-warning" : "h-full bg-foreground/70"}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="flex items-center gap-3 text-[11px] text-muted-foreground">
                    <span>{r.enrolled}/{r.capacity}</span>
                    {r.seats === 0 ? (
                      <StatusDot tone="warning">Full</StatusDot>
                    ) : (
                      <span className="font-medium text-foreground">{r.seats} seats</span>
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
