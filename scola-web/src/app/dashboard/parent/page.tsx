"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import {
  Donut,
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
import { useCurrentUser } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { cn, formatRWF } from "@/lib/utils";
import type { Invoice, Student } from "@/types";

interface AttendanceRow {
  id: string;
  student_id: string;
  status: "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";
  date: string;
}
interface GradeRow {
  id: string;
  student_id: string;
  score: string;
}

interface ChildRoll {
  student: Student;
  className: string | null;
  invoiced: number;
  paid: number;
  balance: number;
  overdue: boolean;
  attendancePct: number;
  avgGrade: number | null;
}

function useParentRoll() {
  const { data: me } = useCurrentUser();
  const children = me?.children ?? [];

  return useQuery<ChildRoll[]>({
    queryKey: ["parent", "roll", children.map((c) => c.id).join(",")],
    enabled: children.length > 0,
    queryFn: async () => {
      const all = await Promise.all(
        children.map(async (c) => {
          const [stuRes, invRes, attRes, gradeRes] = await Promise.all([
            api.get<Student>(`/students/${c.id}`),
            api.get<Invoice[]>(`/parent/children/${c.id}/invoices`),
            api.get<AttendanceRow[]>(`/parent/children/${c.id}/attendance`),
            api.get<GradeRow[]>(`/parent/children/${c.id}/grades`),
          ]);
          const invoiced = invRes.data.reduce((s, i) => s + Number(i.amount), 0);
          const paid = invRes.data.reduce((s, i) => s + Number(i.paid_amount), 0);
          const now = new Date();
          const overdue = invRes.data.some(
            (i) => Number(i.paid_amount) < Number(i.amount) && new Date(i.due_date) < now,
          );
          const total = attRes.data.length || 1;
          const present = attRes.data.filter((a) => a.status === "PRESENT").length;
          const scores = gradeRes.data.map((g) => Number(g.score)).filter((n) => !Number.isNaN(n));
          const avg = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
          return {
            student: stuRes.data,
            className: c.class_name,
            invoiced,
            paid,
            balance: invoiced - paid,
            overdue,
            attendancePct: Math.round((present / total) * 100),
            avgGrade: avg,
          } satisfies ChildRoll;
        }),
      );
      return all;
    },
  });
}

export default function ParentOverviewPage() {
  const { data: me } = useCurrentUser();
  const { data, isLoading } = useParentRoll();

  if (isLoading || !me || !data) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const totalChildren = data.length;
  const totalOwed = data.reduce((s, c) => s + Math.max(0, c.balance), 0);
  const anyOverdue = data.some((c) => c.overdue);
  const avgAttendance =
    data.length > 0 ? Math.round(data.reduce((s, c) => s + c.attendancePct, 0) / data.length) : 0;

  return (
    <div>
      <PageIntro
        eyebrow={`Welcome, ${me.first_name}`}
        title="Your children"
        subtitle="Everything Kigali Bright Academy knows about your kids — at a glance."
      />

      <PulseStrip>
        <PulseCell label="Children">
          <Stat value={totalChildren} />
          <Sub>enrolled at the school</Sub>
        </PulseCell>
        <PulseCell label="Attendance">
          <div className="flex items-center gap-3">
            <Donut value={avgAttendance} tone="auto" />
            <div>
              <Stat value={`${avgAttendance}%`} small />
              <Sub>average across your kids</Sub>
            </div>
          </div>
        </PulseCell>
        <PulseCell label="Outstanding">
          <Stat value={formatRWF(totalOwed)} small />
          <Sub>total owed across children</Sub>
        </PulseCell>
        <PulseCell label="Status">
          <div className="flex items-baseline gap-2">
            <Stat value={anyOverdue ? "Action needed" : "All good"} small />
            <span
              className={cn(
                "inline-block h-1.5 w-1.5 rounded-full",
                anyOverdue ? "bg-danger" : "bg-success",
              )}
            />
          </div>
          <Sub>{anyOverdue ? "you have overdue fees" : "no overdue items"}</Sub>
        </PulseCell>
      </PulseStrip>

      <section>
        <SectionHeading
          eyebrow="Family"
          title={`${totalChildren} ${totalChildren === 1 ? "child" : "children"}`}
        />
        <div className="grid gap-px bg-border sm:grid-cols-2 xl:grid-cols-3">
          {data.map(({ student, className, balance, overdue, attendancePct, avgGrade }) => (
            <Link
              key={student.id}
              href={`/dashboard/parent/children/${student.id}`}
              className="group flex flex-col gap-4 bg-background p-5 transition-colors hover:bg-accent/40"
            >
              <div className="flex items-start gap-3">
                <Monogram first={student.first_name} last={student.last_name} className="h-12 w-12 text-sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-medium leading-tight">
                    {student.first_name} {student.last_name}
                  </p>
                  <p className="mt-0.5 text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    {className ?? "—"} · {student.reg_number}
                  </p>
                </div>
                <ArrowUpRight
                  className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
                  aria-hidden
                />
              </div>

              <div className="grid grid-cols-3 gap-3 border-t border-border/60 pt-3 text-xs tabular-nums">
                <div>
                  <p className="text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
                    Attendance
                  </p>
                  <p className="mt-1 font-medium">{attendancePct}%</p>
                </div>
                <div>
                  <p className="text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
                    Avg grade
                  </p>
                  <p className="mt-1 font-medium">{avgGrade != null ? `${avgGrade}%` : "—"}</p>
                </div>
                <div>
                  <p className="text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
                    Balance
                  </p>
                  <p className={cn("mt-1 font-medium", overdue && "text-danger")}>
                    {balance > 0 ? formatRWF(balance) : "Clear"}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <StatusDot tone={overdue ? "danger" : balance > 0 ? "warning" : "success"}>
                  {overdue ? "Overdue" : balance > 0 ? "Partial" : "Paid up"}
                </StatusDot>
                <span className="text-muted-foreground">View details →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
