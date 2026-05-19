"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";

import {
  GhostButton,
  InkButton,
  PageIntro,
  Pager,
  PulseCell,
  PulseStrip,
  SectionHeading,
  Stat,
  StatusDot,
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
import type { Invoice, Page, SchoolClass, Student } from "@/types";

interface Bulk {
  invoices: Invoice[];
  students: Student[];
  classes: SchoolClass[];
}

function useBulk() {
  return useQuery<Bulk>({
    queryKey: ["bursar", "invoices-bulk"],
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

const STATUS_TONE: Record<Invoice["status"], "success" | "warning" | "danger" | "neutral"> = {
  PAID: "success",
  PARTIAL: "warning",
  PENDING: "neutral",
  OVERDUE: "danger",
};

export default function InvoicesPage() {
  const { data, isLoading } = useBulk();
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [page, setPage] = React.useState(1);
  const pageSize = 15;

  React.useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  if (isLoading || !data) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  const studentMap = new Map(data.students.map((s) => [s.id, s]));
  const classMap = new Map(data.classes.map((c) => [c.id, c.name]));

  const enriched = data.invoices.map((i) => {
    const stu = studentMap.get(i.student_id);
    return {
      ...i,
      studentName: stu ? `${stu.first_name} ${stu.last_name}` : "—",
      regNumber: stu?.reg_number,
      className: stu ? classMap.get(stu.class_id) : undefined,
      balance: Number(i.amount) - Number(i.paid_amount),
    };
  });

  const filtered = enriched.filter((i) => {
    if (statusFilter !== "all" && i.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!i.studentName.toLowerCase().includes(q) && !(i.regNumber?.toLowerCase().includes(q))) {
        return false;
      }
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const slice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const counts = {
    paid: enriched.filter((i) => i.status === "PAID").length,
    partial: enriched.filter((i) => i.status === "PARTIAL").length,
    pending: enriched.filter((i) => i.status === "PENDING").length,
    overdue: enriched.filter((i) => i.status === "OVERDUE").length,
  };

  return (
    <div>
      <PageIntro
        eyebrow="Bursar · Billing"
        title="Invoices"
        subtitle="Every invoice — paid, partial, pending, overdue."
        actions={
          <>
            <GhostButton>Export</GhostButton>
            <InkButton>
              <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
              New invoice
            </InkButton>
          </>
        }
      />

      <PulseStrip>
        <PulseCell label="Paid">
          <Stat value={counts.paid} />
          <Sub>fully settled</Sub>
        </PulseCell>
        <PulseCell label="Partial">
          <Stat value={counts.partial} />
          <Sub>some payment made</Sub>
        </PulseCell>
        <PulseCell label="Pending">
          <Stat value={counts.pending} />
          <Sub>not yet due</Sub>
        </PulseCell>
        <PulseCell label="Overdue">
          <div className="flex items-baseline gap-2">
            <Stat value={counts.overdue} />
            {counts.overdue > 0 ? <span className="inline-block h-1.5 w-1.5 rounded-full bg-danger" /> : null}
          </div>
          <Sub>past due date</Sub>
        </PulseCell>
      </PulseStrip>

      <section>
        <SectionHeading
          eyebrow="Ledger"
          title={
            <>
              {filtered.length}{" "}
              <span className="text-muted-foreground">
                {filtered.length === 1 ? "invoice" : "invoices"}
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
              placeholder="Search by student name or reg #"
              className="h-9 pl-9"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="PAID">Paid</SelectItem>
              <SelectItem value="PARTIAL">Partial</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="OVERDUE">Overdue</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {slice.length === 0 ? (
          <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
            No invoices match these filters.
          </p>
        ) : (
          <ul className="border-y border-border divide-y divide-border/60">
            <li className="grid grid-cols-[1fr_80px_100px_100px_120px_auto] gap-4 px-1 py-2 text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
              <span>Student</span>
              <span>Class</span>
              <span className="text-right">Amount</span>
              <span className="text-right">Paid</span>
              <span className="text-right">Due</span>
              <span>Status</span>
            </li>
            {slice.map((i) => (
              <li
                key={i.id}
                className="grid grid-cols-[1fr_80px_100px_100px_120px_auto] items-center gap-4 px-1 py-3 text-xs tabular-nums"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium leading-tight">{i.studentName}</p>
                  <p className="mt-0.5 truncate font-mono text-[10.5px] text-muted-foreground">
                    {i.regNumber}
                  </p>
                </div>
                <span className="text-muted-foreground">{i.className ?? "—"}</span>
                <span className="text-right">{formatRWF(Number(i.amount))}</span>
                <span className="text-right text-muted-foreground">
                  {formatRWF(Number(i.paid_amount))}
                </span>
                <span className="text-right text-muted-foreground">{formatDate(i.due_date)}</span>
                <StatusDot tone={STATUS_TONE[i.status]}>
                  {i.status.charAt(0) + i.status.slice(1).toLowerCase()}
                </StatusDot>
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
