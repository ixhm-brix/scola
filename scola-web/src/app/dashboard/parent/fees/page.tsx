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
  Stat,
  StatusDot,
  Sub,
} from "@/components/shared/editorial";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { cn, formatDate, formatRWF } from "@/lib/utils";
import type { Invoice } from "@/types";

function useParentFees() {
  return useQuery({
    queryKey: ["parent", "fees"],
    queryFn: async () => {
      const res = await api.get<Invoice[]>("/parent/invoices");
      return res.data;
    },
  });
}

const STATUS_TONE: Record<Invoice["status"], "success" | "warning" | "neutral" | "danger"> = {
  PAID: "success",
  PARTIAL: "warning",
  PENDING: "neutral",
  OVERDUE: "danger",
};

export default function ParentFeesPage() {
  const { data: me } = useCurrentUser();
  const { data: invoices, isLoading } = useParentFees();

  if (isLoading || !me || !invoices) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const childMap = new Map(me.children?.map((c) => [c.id, c]) ?? []);
  const totalInvoiced = invoices.reduce((s, i) => s + Number(i.amount), 0);
  const totalPaid = invoices.reduce((s, i) => s + Number(i.paid_amount), 0);
  const balance = totalInvoiced - totalPaid;
  const pct = totalInvoiced > 0 ? Math.round((totalPaid / totalInvoiced) * 100) : 0;

  const now = new Date();
  const overdue = invoices.filter(
    (i) => Number(i.paid_amount) < Number(i.amount) && new Date(i.due_date) < now,
  );

  return (
    <div>
      <PageIntro
        eyebrow="Family · Finance"
        title="Fees"
        subtitle="Every invoice for every child, in one place."
      />

      <PulseStrip>
        <PulseCell label="Total invoiced">
          <Stat value={formatRWF(totalInvoiced)} small />
          <Sub>{invoices.length} invoices across your family</Sub>
        </PulseCell>
        <PulseCell label="Paid">
          <div className="flex items-center gap-3">
            <Donut value={pct} tone="auto" />
            <div>
              <Stat value={formatRWF(totalPaid)} small />
              <Sub>{pct}% of total</Sub>
            </div>
          </div>
        </PulseCell>
        <PulseCell label="Outstanding">
          <Stat value={formatRWF(Math.max(0, balance))} small />
          <Sub>remaining balance</Sub>
        </PulseCell>
        <PulseCell label="Overdue">
          <div className="flex items-baseline gap-2">
            <Stat value={overdue.length} />
            {overdue.length > 0 ? <span className="inline-block h-1.5 w-1.5 rounded-full bg-danger" /> : null}
          </div>
          <Sub>past due date</Sub>
        </PulseCell>
      </PulseStrip>

      <section>
        <SectionHeading
          eyebrow="Ledger"
          title={`${invoices.length} ${invoices.length === 1 ? "invoice" : "invoices"}`}
          aside={
            balance > 0 ? <GhostButton className="h-8 text-xs">Pay outstanding</GhostButton> : null
          }
        />

        {invoices.length === 0 ? (
          <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
            No invoices yet.
          </p>
        ) : (
          <ul className="border-y border-border divide-y divide-border/60">
            <li className="grid grid-cols-[auto_1fr_100px_100px_120px_auto] gap-4 px-1 py-2 text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
              <span />
              <span>Child</span>
              <span className="text-right">Amount</span>
              <span className="text-right">Paid</span>
              <span className="text-right">Due</span>
              <span>Status</span>
            </li>
            {invoices.map((i) => {
              const child = childMap.get(i.student_id);
              const bal = Number(i.amount) - Number(i.paid_amount);
              const overdueRow = bal > 0 && new Date(i.due_date) < now;
              return (
                <li
                  key={i.id}
                  className="grid grid-cols-[auto_1fr_100px_100px_120px_auto] items-center gap-4 px-1 py-3 text-xs tabular-nums"
                >
                  <Monogram first={child?.first_name} last={child?.last_name} className="h-8 w-8" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium leading-tight">
                      {child ? `${child.first_name} ${child.last_name}` : "—"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {child?.class_name ?? "—"}
                    </p>
                  </div>
                  <span className="text-right">{formatRWF(Number(i.amount))}</span>
                  <span className="text-right text-muted-foreground">
                    {formatRWF(Number(i.paid_amount))}
                  </span>
                  <span className={cn("text-right", overdueRow && "text-danger")}>
                    {formatDate(i.due_date)}
                  </span>
                  <StatusDot tone={overdueRow ? "danger" : STATUS_TONE[i.status]}>
                    {overdueRow ? "Overdue" : i.status.charAt(0) + i.status.slice(1).toLowerCase()}
                  </StatusDot>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
