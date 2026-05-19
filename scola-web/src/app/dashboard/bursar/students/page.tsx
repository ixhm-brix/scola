"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";

import {
  GhostButton,
  Monogram,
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
import { formatRWF } from "@/lib/utils";
import type { Invoice, Page, SchoolClass, Student } from "@/types";

interface Bulk {
  students: Student[];
  classes: SchoolClass[];
  invoices: Invoice[];
}

function useBulk() {
  return useQuery<Bulk>({
    queryKey: ["bursar", "students-bulk"],
    queryFn: async () => {
      const [students, classes, invoices] = await Promise.all([
        api.get<Page<Student>>("/students", { params: { page: 1, limit: 500 } }),
        api.get<Page<SchoolClass>>("/classes", { params: { page: 1, limit: 100 } }),
        api.get<Page<Invoice>>("/invoices", { params: { page: 1, limit: 1000 } }),
      ]);
      return {
        students: students.data.data,
        classes: classes.data.data,
        invoices: invoices.data.data,
      };
    },
  });
}

export default function BursarStudentsPage() {
  const { data, isLoading } = useBulk();
  const [search, setSearch] = React.useState("");
  const [classFilter, setClassFilter] = React.useState<string>("all");
  const [posture, setPosture] = React.useState<string>("all");
  const [page, setPage] = React.useState(1);
  const pageSize = 12;

  React.useEffect(() => {
    setPage(1);
  }, [search, classFilter, posture]);

  if (isLoading || !data) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  // Build balance per student
  const balances: Record<string, { invoiced: number; paid: number; overdue: boolean }> = {};
  const now = new Date();
  for (const i of data.invoices) {
    const cur = balances[i.student_id] ?? { invoiced: 0, paid: 0, overdue: false };
    cur.invoiced += Number(i.amount);
    cur.paid += Number(i.paid_amount);
    if (Number(i.paid_amount) < Number(i.amount) && new Date(i.due_date) < now) cur.overdue = true;
    balances[i.student_id] = cur;
  }

  const classMap = new Map(data.classes.map((c) => [c.id, c.name]));

  const enriched = data.students
    .filter((s) => s.is_active)
    .map((s) => {
      const b = balances[s.id] ?? { invoiced: 0, paid: 0, overdue: false };
      const balance = b.invoiced - b.paid;
      return {
        ...s,
        className: classMap.get(s.class_id) ?? "—",
        balance,
        invoiced: b.invoiced,
        paid: b.paid,
        overdue: b.overdue,
        cleared: balance <= 0 && b.invoiced > 0,
      };
    });

  const filtered = enriched.filter((s) => {
    if (classFilter !== "all" && s.class_id !== classFilter) return false;
    if (posture === "cleared" && !s.cleared) return false;
    if (posture === "owing" && s.balance <= 0) return false;
    if (posture === "overdue" && !s.overdue) return false;
    if (search) {
      const q = search.toLowerCase();
      if (
        !s.first_name.toLowerCase().includes(q) &&
        !s.last_name.toLowerCase().includes(q) &&
        !s.reg_number.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const slice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const cleared = enriched.filter((s) => s.cleared).length;
  const owing = enriched.filter((s) => s.balance > 0).length;
  const overdue = enriched.filter((s) => s.overdue).length;

  return (
    <div>
      <PageIntro
        eyebrow="Bursar · People"
        title="All students"
        subtitle="Every student, viewed through the lens of fees and balances."
        actions={<GhostButton>Export</GhostButton>}
      />

      <PulseStrip>
        <PulseCell label="Active">
          <Stat value={enriched.length} />
          <Sub>students this term</Sub>
        </PulseCell>
        <PulseCell label="Cleared">
          <Stat value={cleared} />
          <Sub>fully paid</Sub>
        </PulseCell>
        <PulseCell label="Owing">
          <Stat value={owing} />
          <Sub>have an outstanding balance</Sub>
        </PulseCell>
        <PulseCell label="Overdue">
          <div className="flex items-baseline gap-2">
            <Stat value={overdue} />
            {overdue > 0 ? <span className="inline-block h-1.5 w-1.5 rounded-full bg-danger" /> : null}
          </div>
          <Sub>past due date</Sub>
        </PulseCell>
      </PulseStrip>

      <section>
        <SectionHeading
          eyebrow="Directory"
          title={
            <>
              {filtered.length}{" "}
              <span className="text-muted-foreground">
                {filtered.length === 1 ? "student" : "students"}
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
              placeholder="Search by name or reg #"
              className="h-9 pl-9"
            />
          </div>
          <Select value={classFilter} onValueChange={setClassFilter}>
            <SelectTrigger className="h-9 w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All classes</SelectItem>
              {data.classes
                .sort((a, b) => a.level - b.level)
                .map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          <Select value={posture} onValueChange={setPosture}>
            <SelectTrigger className="h-9 w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All balances</SelectItem>
              <SelectItem value="cleared">Cleared</SelectItem>
              <SelectItem value="owing">Owing</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {slice.length === 0 ? (
          <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
            No students match these filters.
          </p>
        ) : (
          <ul className="border-y border-border divide-y divide-border/60">
            {slice.map((s) => (
              <li key={s.id} className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-4 px-1 py-3">
                <Monogram first={s.first_name} last={s.last_name} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium leading-tight">
                    {s.first_name} {s.last_name}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    {s.className} · {s.reg_number}
                  </p>
                </div>
                <div className="text-right text-sm tabular-nums">
                  {s.balance > 0 ? (
                    <span className={s.overdue ? "text-danger" : ""}>{formatRWF(s.balance)}</span>
                  ) : (
                    <span className="text-xs text-muted-foreground">Clear</span>
                  )}
                </div>
                <StatusDot
                  tone={s.overdue ? "danger" : s.balance > 0 ? "warning" : "success"}
                >
                  {s.overdue ? "Overdue" : s.balance > 0 ? "Partial" : "Paid"}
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
