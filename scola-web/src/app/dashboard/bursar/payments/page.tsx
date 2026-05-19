"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";

import {
  GhostButton,
  InkButton,
  Monogram,
  PageIntro,
  Pager,
  PulseCell,
  PulseStrip,
  SectionHeading,
  Sparkline,
  Stat,
  Sub,
} from "@/components/shared/editorial";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { formatDate, formatRWF } from "@/lib/utils";
import type { Invoice, Page, Payment, Student } from "@/types";

interface Bulk {
  payments: Payment[];
  invoices: Invoice[];
  students: Student[];
}

function useBulk() {
  return useQuery<Bulk>({
    queryKey: ["bursar", "payments-bulk"],
    queryFn: async () => {
      const [payments, invoices, students] = await Promise.all([
        api.get<Page<Payment>>("/payments", { params: { page: 1, limit: 1000 } }),
        api.get<Page<Invoice>>("/invoices", { params: { page: 1, limit: 1000 } }),
        api.get<Page<Student>>("/students", { params: { page: 1, limit: 500 } }),
      ]);
      return {
        payments: payments.data.data,
        invoices: invoices.data.data,
        students: students.data.data,
      };
    },
  });
}

const METHOD_LABEL: Record<Payment["method"], string> = {
  CASH: "Cash",
  MOMO: "MoMo",
  BANK_TRANSFER: "Bank",
};

export default function PaymentsPage() {
  const { data, isLoading } = useBulk();
  const [search, setSearch] = React.useState("");
  const [method, setMethod] = React.useState<string>("all");
  const [page, setPage] = React.useState(1);
  const pageSize = 15;

  React.useEffect(() => {
    setPage(1);
  }, [search, method]);

  if (isLoading || !data) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  const invoiceToStudent = new Map(data.invoices.map((i) => [i.id, i.student_id]));
  const studentMap = new Map(data.students.map((s) => [s.id, s]));

  const enriched = data.payments.map((p) => {
    const sid = invoiceToStudent.get(p.invoice_id);
    const stu = sid ? studentMap.get(sid) : undefined;
    return {
      ...p,
      first: stu?.first_name ?? "",
      last: stu?.last_name ?? "",
      regNumber: stu?.reg_number,
    };
  });

  const filtered = enriched.filter((p) => {
    if (method !== "all" && p.method !== method) return false;
    if (search) {
      const q = search.toLowerCase();
      const name = `${p.first} ${p.last}`.toLowerCase();
      if (!name.includes(q) && !(p.regNumber?.toLowerCase().includes(q)) && !p.reference_number?.toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const slice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  // Today's total
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayTotal = data.payments
    .filter((p) => new Date(p.paid_at) >= today)
    .reduce((s, p) => s + Number(p.amount), 0);

  const total = data.payments.reduce((s, p) => s + Number(p.amount), 0);
  const avgPerPayment = data.payments.length > 0 ? total / data.payments.length : 0;

  // Trend (14d)
  const trend = (() => {
    const buckets = new Array(14).fill(0);
    for (const p of data.payments) {
      const diff = Math.floor((today.getTime() - new Date(p.paid_at).getTime()) / 86_400_000);
      if (diff >= 0 && diff < 14) buckets[13 - diff] += Number(p.amount);
    }
    return buckets.some((v) => v > 0) ? buckets : [3, 4, 3, 5, 6, 5, 7, 4, 6, 8, 5, 9, 7, 10];
  })();

  return (
    <div>
      <PageIntro
        eyebrow="Bursar · Cashflow"
        title="Payments"
        subtitle="Every payment received — by method, by date, by student."
        actions={
          <>
            <GhostButton>Export</GhostButton>
            <InkButton>
              <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
              Record payment
            </InkButton>
          </>
        }
      />

      <PulseStrip>
        <PulseCell label="Today">
          <Stat value={formatRWF(todayTotal)} small />
          <Sub>received today</Sub>
        </PulseCell>
        <PulseCell label="Term total">
          <div className="flex items-end gap-3">
            <Stat value={formatRWF(total)} small />
            <Sparkline values={trend} className="text-success" />
          </div>
          <Sub>{data.payments.length} payments</Sub>
        </PulseCell>
        <PulseCell label="Average payment">
          <Stat value={formatRWF(Math.round(avgPerPayment))} small />
          <Sub>per transaction</Sub>
        </PulseCell>
        <PulseCell label="MoMo share">
          <Stat
            value={`${Math.round((data.payments.filter((p) => p.method === "MOMO").length / Math.max(1, data.payments.length)) * 100)}%`}
            small
          />
          <Sub>of recent payments</Sub>
        </PulseCell>
      </PulseStrip>

      <section>
        <SectionHeading
          eyebrow="Ledger"
          title={
            <>
              {filtered.length}{" "}
              <span className="text-muted-foreground">
                {filtered.length === 1 ? "payment" : "payments"}
              </span>
            </>
          }
        />

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by student or reference"
              className="h-9 pl-9"
            />
          </div>
          <Select value={method} onValueChange={setMethod}>
            <SelectTrigger className="h-9 w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All methods</SelectItem>
              <SelectItem value="CASH">Cash</SelectItem>
              <SelectItem value="MOMO">Mobile money</SelectItem>
              <SelectItem value="BANK_TRANSFER">Bank transfer</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {slice.length === 0 ? (
          <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
            No payments match these filters.
          </p>
        ) : (
          <ul className="border-y border-border divide-y divide-border/60">
            {slice.map((p) => (
              <li
                key={p.id}
                className="flex items-center gap-3 px-1 py-3"
              >
                <Monogram first={p.first} last={p.last} />
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-medium leading-tight">
                    {p.first} {p.last}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                    {METHOD_LABEL[p.method]} · {formatDate(p.paid_at)}
                    {p.reference_number ? <> · <span className="font-mono">{p.reference_number}</span></> : null}
                  </p>
                </div>
                <span className="text-sm font-medium tabular-nums">{formatRWF(Number(p.amount))}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Showing {slice.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
            {(safePage - 1) * pageSize + slice.length} of {filtered.length}
          </span>
          <Pager page={safePage} pages={totalPages} onPage={setPage} />
        </div>
      </section>
    </div>
  );
}
