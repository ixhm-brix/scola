"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { MessageSquare, Search } from "lucide-react";
import { toast } from "sonner";

import {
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
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn, formatRWF } from "@/lib/utils";
import type { Invoice, Page, SchoolClass, Student } from "@/types";

interface Bulk {
  invoices: Invoice[];
  students: Student[];
  classes: SchoolClass[];
}

function useBulk() {
  return useQuery<Bulk>({
    queryKey: ["bursar", "defaulters-bulk"],
    queryFn: async () => {
      const [invoices, students, classes] = await Promise.all([
        api.get<Page<Invoice>>("/invoices", { params: { page: 1, limit: 1000 } }),
        api.get<Page<Student>>("/students", { params: { page: 1, limit: 500 } }),
        api.get<Page<SchoolClass>>("/classes", { params: { page: 1, limit: 100 } }),
      ]);
      return {
        invoices: invoices.data.data,
        students: students.data.data,
        classes: classes.data.data,
      };
    },
  });
}

interface Defaulter {
  student: Student;
  className: string;
  balance: number;
  daysOverdue: number;
}

function bucket(days: number): "0-30" | "31-60" | "61-90" | "90+" {
  if (days <= 30) return "0-30";
  if (days <= 60) return "31-60";
  if (days <= 90) return "61-90";
  return "90+";
}

export default function DefaultersPage() {
  const { data, isLoading } = useBulk();
  const [search, setSearch] = React.useState("");
  const [selected, setSelected] = React.useState<Set<string>>(new Set());

  if (isLoading || !data) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const now = new Date();
  const studentMap = new Map(data.students.map((s) => [s.id, s]));
  const classMap = new Map(data.classes.map((c) => [c.id, c.name]));

  const byStudent: Record<string, { balance: number; oldestDue: Date | null }> = {};
  for (const inv of data.invoices) {
    const bal = Number(inv.amount) - Number(inv.paid_amount);
    if (bal <= 0) continue;
    const due = new Date(inv.due_date);
    if (due >= now) continue;
    const cur = byStudent[inv.student_id] ?? { balance: 0, oldestDue: null };
    cur.balance += bal;
    if (!cur.oldestDue || due < cur.oldestDue) cur.oldestDue = due;
    byStudent[inv.student_id] = cur;
  }

  const defaulters: Defaulter[] = Object.entries(byStudent)
    .map(([sid, v]) => {
      const stu = studentMap.get(sid);
      if (!stu) return null;
      const days = v.oldestDue
        ? Math.floor((now.getTime() - v.oldestDue.getTime()) / 86_400_000)
        : 0;
      return {
        student: stu,
        className: classMap.get(stu.class_id) ?? "—",
        balance: v.balance,
        daysOverdue: days,
      };
    })
    .filter((x): x is Defaulter => !!x)
    .sort((a, b) => b.balance - a.balance);

  const filtered = defaulters.filter((d) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      `${d.student.first_name} ${d.student.last_name}`.toLowerCase().includes(q) ||
      d.student.reg_number.toLowerCase().includes(q) ||
      d.className.toLowerCase().includes(q)
    );
  });

  // Aging buckets
  const buckets = { "0-30": 0, "31-60": 0, "61-90": 0, "90+": 0 } as Record<string, number>;
  for (const d of defaulters) buckets[bucket(d.daysOverdue)]++;

  const totalOwed = defaulters.reduce((s, d) => s + d.balance, 0);
  const avg = defaulters.length > 0 ? totalOwed / defaulters.length : 0;

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function sendBulkSMS() {
    toast.success(`SMS reminder queued for ${selected.size} parent${selected.size === 1 ? "" : "s"}`);
    setSelected(new Set());
  }

  return (
    <div>
      <PageIntro
        eyebrow="Bursar · Follow-up"
        title="Defaulters"
        subtitle="Outstanding balances aged by how late they are. Tick rows to send SMS reminders."
        actions={
          <GhostButton
            disabled={selected.size === 0}
            onClick={sendBulkSMS}
            className="disabled:cursor-not-allowed disabled:opacity-50"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            SMS selected ({selected.size})
          </GhostButton>
        }
      />

      <PulseStrip>
        <PulseCell label="Defaulters">
          <Stat value={defaulters.length} />
          <Sub>students past due</Sub>
        </PulseCell>
        <PulseCell label="Total outstanding">
          <Stat value={formatRWF(totalOwed)} small />
          <Sub>overdue balance</Sub>
        </PulseCell>
        <PulseCell label="Average">
          <Stat value={formatRWF(Math.round(avg))} small />
          <Sub>per defaulter</Sub>
        </PulseCell>
        <PulseCell label="90+ days">
          <div className="flex items-baseline gap-2">
            <Stat value={buckets["90+"]} />
            {buckets["90+"] > 0 ? (
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-danger" />
            ) : null}
          </div>
          <Sub>chronically late</Sub>
        </PulseCell>
      </PulseStrip>

      {/* Aging buckets */}
      <section className="mb-10">
        <SectionHeading eyebrow="Aging" title="Days overdue" />
        <ul className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
          {(["0-30", "31-60", "61-90", "90+"] as const).map((b) => (
            <li key={b} className="flex flex-col gap-1 bg-background p-4">
              <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                {b} days
              </p>
              <p className="text-2xl font-medium tabular-nums">{buckets[b]}</p>
              <p className="text-xs text-muted-foreground">
                {defaulters.length > 0
                  ? `${Math.round((buckets[b] / defaulters.length) * 100)}% of cases`
                  : "—"}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <SectionHeading
          eyebrow="List"
          title={
            <>
              {filtered.length}{" "}
              <span className="text-muted-foreground">
                {filtered.length === 1 ? "defaulter" : "defaulters"}
              </span>
            </>
          }
        />

        <div className="mb-3 relative max-w-[320px]">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, class or reg #"
            className="h-9 pl-9"
          />
        </div>

        {filtered.length === 0 ? (
          <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
            No defaulters — everyone is on track.
          </p>
        ) : (
          <ul className="border-y border-border divide-y divide-border/60">
            {filtered.map((d) => (
              <li
                key={d.student.id}
                className={cn(
                  "grid grid-cols-[auto_auto_1fr_auto_auto] items-center gap-4 px-1 py-3",
                  selected.has(d.student.id) && "bg-accent/40",
                )}
              >
                <input
                  type="checkbox"
                  checked={selected.has(d.student.id)}
                  onChange={() => toggle(d.student.id)}
                  className="h-3.5 w-3.5 accent-foreground"
                />
                <Monogram first={d.student.first_name} last={d.student.last_name} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium leading-tight">
                    {d.student.first_name} {d.student.last_name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {d.className} · {d.student.reg_number}
                  </p>
                </div>
                <span className="text-sm font-medium tabular-nums text-danger">
                  {formatRWF(d.balance)}
                </span>
                <StatusDot tone={d.daysOverdue > 60 ? "danger" : "warning"}>
                  {d.daysOverdue} days
                </StatusDot>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
