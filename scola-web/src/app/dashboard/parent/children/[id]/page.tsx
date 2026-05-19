"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";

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
import { cn, formatDate, formatRWF } from "@/lib/utils";
import type { Invoice, Student } from "@/types";

interface AttendanceRow {
  id: string;
  date: string;
  status: "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";
  subject_id: string;
}
interface GradeRow {
  id: string;
  subject_id: string;
  term_id: string;
  score: string;
  grade_type: "CAT1" | "CAT2" | "EXAM" | "FINAL";
}

function useChildBundle(id: string) {
  return useQuery({
    queryKey: ["parent", "child", id],
    enabled: !!id,
    queryFn: async () => {
      const [stuRes, invRes, attRes, gradeRes] = await Promise.all([
        api.get<Student>(`/students/${id}`),
        api.get<Invoice[]>(`/parent/children/${id}/invoices`),
        api.get<AttendanceRow[]>(`/parent/children/${id}/attendance`),
        api.get<GradeRow[]>(`/parent/children/${id}/grades`),
      ]);
      return {
        student: stuRes.data,
        invoices: invRes.data,
        attendance: attRes.data,
        grades: gradeRes.data,
      };
    },
  });
}

const STATUS_TONE: Record<AttendanceRow["status"], "success" | "warning" | "danger" | "neutral"> = {
  PRESENT: "success",
  LATE: "warning",
  ABSENT: "danger",
  EXCUSED: "neutral",
};

const GRADE_LABEL: Record<GradeRow["grade_type"], string> = {
  CAT1: "CAT 1",
  CAT2: "CAT 2",
  EXAM: "Exam",
  FINAL: "Final",
};

export default function ChildDetailPage() {
  const params = useParams<{ id: string }>();
  const { data, isLoading } = useChildBundle(params.id);
  const { data: me } = useCurrentUser();
  const childMeta = me?.children?.find((c) => c.id === params.id);

  if (isLoading || !data) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const { student, invoices, attendance, grades } = data;
  const totalInvoiced = invoices.reduce((s, i) => s + Number(i.amount), 0);
  const totalPaid = invoices.reduce((s, i) => s + Number(i.paid_amount), 0);
  const balance = totalInvoiced - totalPaid;

  const present = attendance.filter((a) => a.status === "PRESENT").length;
  const total = attendance.length || 1;
  const attendancePct = Math.round((present / total) * 100);

  const scores = grades.map((g) => Number(g.score)).filter((n) => !Number.isNaN(n));
  const avgGrade =
    scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;

  return (
    <div>
      <PageIntro
        eyebrow={`Parent · ${childMeta?.relationship?.toLowerCase() ?? "guardian"}`}
        title={`${student.first_name} ${student.last_name}`}
        subtitle={`${childMeta?.class_name ?? "—"} · ${student.reg_number}`}
      />

      <PulseStrip>
        <PulseCell label="Attendance">
          <div className="flex items-center gap-3">
            <Donut value={attendancePct} tone="auto" />
            <div>
              <Stat value={`${attendancePct}%`} small />
              <Sub>
                {present} present · {attendance.length - present} missed
              </Sub>
            </div>
          </div>
        </PulseCell>
        <PulseCell label="Average grade">
          <Stat value={scores.length ? `${avgGrade}%` : "—"} small />
          <Sub>across {scores.length} assessments</Sub>
        </PulseCell>
        <PulseCell label="Invoiced">
          <Stat value={formatRWF(totalInvoiced)} small />
          <Sub>{invoices.length} invoices</Sub>
        </PulseCell>
        <PulseCell label="Balance">
          <Stat value={balance > 0 ? formatRWF(balance) : "Clear"} small />
          <Sub>{balance > 0 ? "outstanding" : "fully paid"}</Sub>
        </PulseCell>
      </PulseStrip>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Grades */}
        <section>
          <SectionHeading
            eyebrow="Academics"
            title="Recent assessments"
            aside={<span>{grades.length} total</span>}
          />
          {grades.length === 0 ? (
            <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
              No grades recorded yet.
            </p>
          ) : (
            <ul className="border-y border-border divide-y divide-border/60">
              {grades.slice(0, 8).map((g) => {
                const n = Number(g.score);
                const tone =
                  n >= 70 ? "success" : n >= 50 ? "warning" : "danger";
                return (
                  <li
                    key={g.id}
                    className="grid grid-cols-[1fr_80px_auto] items-center gap-4 px-1 py-2.5 text-xs tabular-nums"
                  >
                    <span className="text-muted-foreground">{GRADE_LABEL[g.grade_type]}</span>
                    <span className="font-medium">{n}%</span>
                    <StatusDot tone={tone}>
                      {n >= 70 ? "Strong" : n >= 50 ? "Fair" : "Below"}
                    </StatusDot>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Invoices */}
        <section>
          <SectionHeading
            eyebrow="Finance"
            title="Invoices"
            aside={<span>{invoices.length} on record</span>}
          />
          {invoices.length === 0 ? (
            <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
              No invoices yet.
            </p>
          ) : (
            <ul className="border-y border-border divide-y divide-border/60">
              {invoices.slice(0, 8).map((i) => {
                const bal = Number(i.amount) - Number(i.paid_amount);
                const now = new Date();
                const overdue = bal > 0 && new Date(i.due_date) < now;
                return (
                  <li
                    key={i.id}
                    className="grid grid-cols-[1fr_80px_80px_auto] items-center gap-4 px-1 py-2.5 text-xs tabular-nums"
                  >
                    <span className="text-muted-foreground">{formatDate(i.due_date)}</span>
                    <span className="font-medium">{formatRWF(Number(i.amount))}</span>
                    <span className={cn("text-right", overdue && "text-danger")}>
                      {bal > 0 ? formatRWF(bal) : "Paid"}
                    </span>
                    <StatusDot
                      tone={i.status === "PAID" ? "success" : overdue ? "danger" : "warning"}
                    >
                      {i.status.charAt(0) + i.status.slice(1).toLowerCase()}
                    </StatusDot>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section className="mt-10">
        <SectionHeading
          eyebrow="Daily"
          title="Attendance log"
          aside={<span>last {Math.min(10, attendance.length)}</span>}
        />
        {attendance.length === 0 ? (
          <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
            No attendance recorded yet.
          </p>
        ) : (
          <ul className="border-y border-border divide-y divide-border/60">
            {attendance.slice(0, 10).map((a) => (
              <li
                key={a.id}
                className="grid grid-cols-[120px_1fr_auto] items-center gap-4 px-1 py-2.5 text-xs tabular-nums"
              >
                <span className="font-mono text-muted-foreground">{formatDate(a.date)}</span>
                <span className="text-muted-foreground">Subject session</span>
                <StatusDot tone={STATUS_TONE[a.status]}>
                  {a.status.charAt(0) + a.status.slice(1).toLowerCase()}
                </StatusDot>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
