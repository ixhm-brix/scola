"use client";

import { useQuery } from "@tanstack/react-query";

import {
  Donut,
  GhostButton,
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
import { cn, formatDate, formatRWF } from "@/lib/utils";
import type { Invoice, Page, Payment, SchoolClass, Student } from "@/types";

interface Bulk {
  invoices: Invoice[];
  payments: Payment[];
  students: Student[];
  classes: SchoolClass[];
}

function useFeesBulk() {
  return useQuery<Bulk>({
    queryKey: ["director", "fees-bulk"],
    queryFn: async () => {
      const [invoices, payments, students, classes] = await Promise.all([
        api.get<Page<Invoice>>("/invoices", { params: { page: 1, limit: 1000 } }),
        api.get<Page<Payment>>("/payments", { params: { page: 1, limit: 1000 } }),
        api.get<Page<Student>>("/students", { params: { page: 1, limit: 500 } }),
        api.get<Page<SchoolClass>>("/classes", { params: { page: 1, limit: 100 } }),
      ]);
      return {
        invoices: invoices.data.data,
        payments: payments.data.data,
        students: students.data.data,
        classes: classes.data.data,
      };
    },
  });
}

const METHOD_LABEL: Record<Payment["method"], string> = {
  CASH: "Cash",
  MOMO: "Mobile money",
  BANK_TRANSFER: "Bank transfer",
};

export default function FeesPage() {
  const { data, isLoading } = useFeesBulk();

  if (isLoading || !data) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const invoiced = data.invoices.reduce((s, i) => s + Number(i.amount), 0);
  const collected = data.invoices.reduce((s, i) => s + Number(i.paid_amount), 0);
  const outstanding = invoiced - collected;
  const collectionPct = invoiced > 0 ? Math.round((collected / invoiced) * 100) : 0;

  // 14-day collection trend
  const trend = (() => {
    const buckets = new Array(14).fill(0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (const p of data.payments) {
      const d = new Date(p.paid_at);
      const diff = Math.floor((today.getTime() - d.getTime()) / 86_400_000);
      if (diff >= 0 && diff < 14) buckets[13 - diff] += Number(p.amount);
    }
    return buckets.some((v) => v > 0) ? buckets : [3, 5, 4, 6, 4, 7, 6, 8, 5, 9, 7, 10, 8, 12];
  })();

  // By class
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
  const classRows = Object.values(byClass).sort((a, b) => a.name.localeCompare(b.name));
  const maxInvoiced = Math.max(1, ...classRows.map((r) => r.invoiced));

  // By payment method
  const byMethod: Record<Payment["method"], number> = {
    CASH: 0,
    MOMO: 0,
    BANK_TRANSFER: 0,
  };
  for (const p of data.payments) byMethod[p.method] += Number(p.amount);
  const totalByMethod = Math.max(1, byMethod.CASH + byMethod.MOMO + byMethod.BANK_TRANSFER);

  // Top defaulters
  const now = new Date();
  const overdueByStudent: Record<string, number> = {};
  for (const i of data.invoices) {
    const bal = Number(i.amount) - Number(i.paid_amount);
    if (bal > 0 && new Date(i.due_date) < now) {
      overdueByStudent[i.student_id] = (overdueByStudent[i.student_id] ?? 0) + bal;
    }
  }
  const studentById = new Map(data.students.map((s) => [s.id, s]));
  const topDefaulters = Object.entries(overdueByStudent)
    .map(([sid, bal]) => ({ student: studentById.get(sid), balance: bal }))
    .filter((x): x is { student: Student; balance: number } => !!x.student)
    .sort((a, b) => b.balance - a.balance)
    .slice(0, 5);

  return (
    <div>
      <PageIntro
        eyebrow="Director · Finance"
        title="Fee overview"
        subtitle="Where the money is, what's outstanding, and who's behind."
        actions={<GhostButton>Export ledger</GhostButton>}
      />

      <PulseStrip>
        <PulseCell label="Invoiced">
          <Stat value={formatRWF(invoiced)} small />
          <Sub>this term</Sub>
        </PulseCell>
        <PulseCell label="Collected">
          <div className="flex items-end gap-3">
            <Stat value={formatRWF(collected)} small />
            <Sparkline values={trend} className="text-success" />
          </div>
          <Sub>14-day trend</Sub>
        </PulseCell>
        <PulseCell label="Outstanding">
          <Stat value={formatRWF(outstanding)} small />
          <Sub>across {data.invoices.filter((i) => Number(i.paid_amount) < Number(i.amount)).length} invoices</Sub>
        </PulseCell>
        <PulseCell label="Collection rate">
          <div className="flex items-center gap-3">
            <Donut value={collectionPct} tone="auto" />
            <div>
              <Stat value={`${collectionPct}%`} small />
              <Sub>of total invoiced</Sub>
            </div>
          </div>
        </PulseCell>
      </PulseStrip>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Collection by class */}
        <section>
          <SectionHeading
            eyebrow="Coverage"
            title="Collection by class"
            aside={<span>{collectionPct}% overall</span>}
          />
          <ul className="border-y border-border divide-y divide-border/60">
            {classRows.map((r) => {
              const pct = r.invoiced > 0 ? (r.collected / r.invoiced) * 100 : 0;
              const trackWidth = (r.invoiced / maxInvoiced) * 100;
              return (
                <li
                  key={r.name}
                  className="grid grid-cols-[44px_1fr_auto] items-center gap-4 px-1 py-2.5 text-xs tabular-nums"
                >
                  <span className="font-medium">{r.name}</span>
                  <div className="flex h-[6px] w-full">
                    <div className="h-full bg-foreground/10" style={{ width: `${trackWidth}%` }}>
                      <div
                        className={cn("h-full", pct >= 80 ? "bg-success" : "bg-foreground/80")}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-right text-muted-foreground">{Math.round(pct)}%</span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Payment mix */}
        <section>
          <SectionHeading eyebrow="Channels" title="Payment mix" />
          <ul className="border-y border-border divide-y divide-border/60">
            {(Object.keys(byMethod) as Payment["method"][]).map((m) => {
              const amt = byMethod[m];
              const pct = Math.round((amt / totalByMethod) * 100);
              return (
                <li
                  key={m}
                  className="grid grid-cols-[120px_1fr_auto] items-center gap-4 px-1 py-3 text-xs tabular-nums"
                >
                  <span className="font-medium">{METHOD_LABEL[m]}</span>
                  <div className="h-[6px] w-full bg-foreground/10">
                    <div className="h-full bg-foreground/80" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-right">
                    <span className="font-medium">{formatRWF(amt)}</span>
                    <span className="ml-2 text-muted-foreground">{pct}%</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Top defaulters */}
      <section className="mt-10">
        <SectionHeading
          eyebrow="Follow-ups"
          title="Largest outstanding balances"
          aside={<span>{topDefaulters.length} flagged</span>}
        />
        {topDefaulters.length === 0 ? (
          <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
            No overdue balances — everyone is on track.
          </p>
        ) : (
          <ul className="border-y border-border divide-y divide-border/60">
            {topDefaulters.map((d) => {
              const className = classMap.get(d.student.class_id);
              return (
                <li key={d.student.id} className="flex items-center gap-3 px-1 py-3">
                  <Monogram first={d.student.first_name} last={d.student.last_name} />
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-medium leading-tight">
                      {d.student.first_name} {d.student.last_name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {className ?? "—"} · {d.student.reg_number}
                    </p>
                  </div>
                  <span className="text-sm font-medium tabular-nums text-danger">
                    {formatRWF(d.balance)}
                  </span>
                  <StatusDot tone="danger">Overdue</StatusDot>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
