"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import {
  Donut,
  Monogram,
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
import { cn, formatDate, formatRWF } from "@/lib/utils";
import type { Invoice, Page, SchoolClass, Staff, Student } from "@/types";

interface Bulk {
  students: Student[];
  staff: Staff[];
  classes: SchoolClass[];
  invoices: Invoice[];
}

function useDirectorBulk() {
  return useQuery<Bulk>({
    queryKey: ["director", "overview-bulk"],
    queryFn: async () => {
      const [students, staff, classes, invoices] = await Promise.all([
        api.get<Page<Student>>("/students", { params: { page: 1, limit: 500 } }),
        api.get<Page<Staff>>("/staff", { params: { page: 1, limit: 100 } }),
        api.get<Page<SchoolClass>>("/classes", { params: { page: 1, limit: 100 } }),
        api.get<Page<Invoice>>("/invoices", { params: { page: 1, limit: 1000 } }),
      ]);
      return {
        students: students.data.data,
        staff: staff.data.data,
        classes: classes.data.data,
        invoices: invoices.data.data,
      };
    },
  });
}

export default function DirectorOverviewPage() {
  const { data, isLoading } = useDirectorBulk();

  if (isLoading || !data) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const activeStudents = data.students.filter((s) => s.is_active);
  const activeStaff = data.staff.filter((s) => s.is_active);

  const totalInvoiced = data.invoices.reduce((s, i) => s + Number(i.amount), 0);
  const totalCollected = data.invoices.reduce((s, i) => s + Number(i.paid_amount), 0);
  const collectionPct = totalInvoiced > 0 ? Math.round((totalCollected / totalInvoiced) * 100) : 0;

  // Recent enrollments — latest 5 active students
  const recent = [...activeStudents]
    .sort((a, b) => (a.enrollment_date < b.enrollment_date ? 1 : -1))
    .slice(0, 5);

  // Fee collection by class
  const classMap = new Map(data.classes.map((c) => [c.id, c.name]));
  const studentClass = new Map(data.students.map((s) => [s.id, s.class_id]));
  const byClass: Record<string, { name: string; invoiced: number; collected: number }> = {};
  for (const inv of data.invoices) {
    const cid = studentClass.get(inv.student_id);
    const name = (cid && classMap.get(cid)) || "—";
    if (!byClass[name]) byClass[name] = { name, invoiced: 0, collected: 0 };
    byClass[name].invoiced += Number(inv.amount);
    byClass[name].collected += Number(inv.paid_amount);
  }
  const collectionRows = Object.values(byClass).sort((a, b) => a.name.localeCompare(b.name));
  const maxInvoiced = Math.max(1, ...collectionRows.map((r) => r.invoiced));

  return (
    <div>
      <PageIntro
        eyebrow="Director · Kigali Bright Academy"
        title="Overview"
        subtitle="A snapshot of operations across the school for the current term."
      />

      <PulseStrip>
        <PulseCell label="Enrolled">
          <Stat value={activeStudents.length} />
          <Sub>across {data.classes.length} classes</Sub>
        </PulseCell>
        <PulseCell label="Staff">
          <Stat value={activeStaff.length} />
          <Sub>{data.staff.filter((s) => s.role === "TEACHER").length} teachers</Sub>
        </PulseCell>
        <PulseCell label="Collection rate">
          <div className="flex items-center gap-3">
            <Donut value={collectionPct} tone="auto" />
            <div>
              <Stat value={`${collectionPct}%`} small />
              <Sub>{formatRWF(totalCollected)}</Sub>
            </div>
          </div>
        </PulseCell>
        <PulseCell label="Active classes">
          <Stat value={data.classes.length} />
          <Sub>P1–P6 · S1–S6</Sub>
        </PulseCell>
      </PulseStrip>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Recent enrollments */}
        <section>
          <SectionHeading
            eyebrow="People"
            title="Recent enrollments"
            aside={
              <Link
                href="/dashboard/director/students"
                className="underline-offset-4 hover:text-foreground hover:underline"
              >
                View all →
              </Link>
            }
          />
          <ul className="border-y border-border">
            {recent.map((s) => (
              <li
                key={s.id}
                className="flex items-center gap-3 border-b border-border/60 px-1 py-3 last:border-b-0"
              >
                <Monogram first={s.first_name} last={s.last_name} />
                <div className="flex-1">
                  <p className="text-sm font-medium leading-tight">
                    {s.first_name} {s.last_name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {classMap.get(s.class_id) ?? "—"} · {s.reg_number}
                  </p>
                </div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {formatDate(s.enrollment_date)}
                </p>
                <StatusDot tone={s.is_active ? "success" : "neutral"}>
                  {s.is_active ? "Active" : "Inactive"}
                </StatusDot>
              </li>
            ))}
          </ul>
        </section>

        {/* Fee collection by class */}
        <section>
          <SectionHeading
            eyebrow="Finance"
            title="Fee collection by class"
            aside={<span>{collectionPct}% collected overall</span>}
          />
          <ul className="border-y border-border divide-y divide-border/60">
            {collectionRows.map((r) => {
              const pct = r.invoiced > 0 ? (r.collected / r.invoiced) * 100 : 0;
              const trackWidth = (r.invoiced / maxInvoiced) * 100;
              return (
                <li
                  key={r.name}
                  className="grid grid-cols-[44px_1fr_64px] items-center gap-4 px-1 py-2.5 text-xs tabular-nums"
                >
                  <span className="font-medium">{r.name}</span>
                  <div className="flex h-[6px] w-full">
                    <div className="h-full bg-foreground/10" style={{ width: `${trackWidth}%` }}>
                      <div
                        className={cn(
                          "h-full",
                          pct >= 80 ? "bg-success" : "bg-foreground/80",
                        )}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-right text-muted-foreground">{Math.round(pct)}%</span>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 flex items-center gap-4 text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-3 bg-foreground/80" /> Collected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-3 bg-foreground/10" /> Invoiced
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
