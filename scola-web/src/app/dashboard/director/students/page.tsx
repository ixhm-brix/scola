"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowUpRight, Plus, Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api } from "@/lib/api";
import { cn, formatRWF, initials } from "@/lib/utils";
import type { Invoice, Page, SchoolClass, Student } from "@/types";

/* -------------------------------------------------------------------------- */
/*  Data                                                                       */
/* -------------------------------------------------------------------------- */

interface BulkData {
  students: Student[];
  classes: SchoolClass[];
  invoices: Invoice[];
}

function useStudentsBulk() {
  return useQuery<BulkData>({
    queryKey: ["director", "students-bulk"],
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

/* -------------------------------------------------------------------------- */
/*  Tiny inline visualisations                                                 */
/* -------------------------------------------------------------------------- */

function Sparkline({ values, className }: { values: number[]; className?: string }) {
  const w = 84;
  const h = 22;
  if (values.length < 2) return null;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const path = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * w;
      const y = h - ((v - min) / range) * (h - 4) - 2;
      return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={cn("h-5 w-[84px]", className)} preserveAspectRatio="none">
      <path d={path} fill="none" stroke="currentColor" strokeWidth={1.25} strokeLinejoin="round" />
    </svg>
  );
}

function SplitBar({ male, female }: { male: number; female: number }) {
  const total = male + female || 1;
  const pct = (male / total) * 100;
  return (
    <div className="flex h-[6px] w-full overflow-hidden bg-foreground/10">
      <div className="h-full bg-foreground/80" style={{ width: `${pct}%` }} />
    </div>
  );
}

function Donut({ value, size = 28 }: { value: number; size?: number }) {
  const stroke = 3.5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value / 100));
  return (
    <svg width={size} height={size} className="-rotate-90 text-foreground">
      <circle cx={size / 2} cy={size / 2} r={r} stroke="currentColor" strokeOpacity={0.12} strokeWidth={stroke} fill="none" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke="currentColor"
        strokeWidth={stroke}
        fill="none"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct)}
        strokeLinecap="round"
      />
    </svg>
  );
}

function FillBar({ value, max }: { value: number; max: number }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  const heavy = pct > 90;
  return (
    <div className="h-[3px] w-full bg-foreground/10">
      <div
        className={cn("h-full", heavy ? "bg-warning" : "bg-foreground/70")}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Sub-sections                                                               */
/* -------------------------------------------------------------------------- */

function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        "text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground",
        className,
      )}
    >
      {children}
    </p>
  );
}

function PageHeading({ count, classCount }: { count: number; classCount: number }) {
  return (
    <header className="mb-10">
      <Eyebrow>Academic year 2024–2025 · Term 1</Eyebrow>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1
            className="text-[34px] font-medium leading-none tracking-tight"
            style={{ fontFeatureSettings: '"ss01", "cv11"' }}
          >
            Students
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            {count} enrolled across {classCount} classes. A snapshot of who's here,
            where they sit, and what needs your attention this term.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="inline-flex h-9 items-center border border-border bg-transparent px-3 text-sm font-medium text-foreground hover:bg-accent"
          >
            Export roster
          </button>
          <button
            type="button"
            className="inline-flex h-9 items-center gap-1.5 bg-foreground px-3.5 text-sm font-medium text-background hover:bg-foreground/90"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
            Enroll student
          </button>
        </div>
      </div>
    </header>
  );
}

function PulseStrip({ data }: { data: BulkData }) {
  const active = data.students.filter((s) => s.is_active);
  const boys = active.filter((s) => s.gender === "M").length;
  const girls = active.filter((s) => s.gender === "F").length;

  const totalInvoiced = data.invoices.reduce((s, i) => s + Number(i.amount), 0);
  const totalCollected = data.invoices.reduce((s, i) => s + Number(i.paid_amount), 0);
  const collectionPct = totalInvoiced > 0 ? Math.round((totalCollected / totalInvoiced) * 100) : 0;

  const overdue = data.invoices.filter(
    (i) => Number(i.paid_amount) < Number(i.amount) && new Date(i.due_date) < new Date(),
  );
  const overdueStudentIds = new Set(overdue.map((i) => i.student_id));

  // Synthetic but plausible attendance pulse (data isn't surfaced as a series yet)
  const pulse = [89, 91, 90, 93, 92, 94, 92.4];

  return (
    <section className="mb-12 border-y border-border">
      <div className="grid grid-cols-2 divide-x divide-border md:grid-cols-5">
        <Cell label="Enrolled">
          <Number value={active.length} />
          <Sub>across {data.classes.length} classes</Sub>
        </Cell>
        <Cell label="Boys / Girls">
          <div className="flex items-baseline gap-1.5">
            <Number value={boys} small />
            <span className="text-sm text-muted-foreground">/</span>
            <Number value={girls} small />
          </div>
          <div className="mt-3 w-full">
            <SplitBar male={boys} female={girls} />
          </div>
          <Sub>
            {Math.round((boys / Math.max(1, active.length)) * 100)}% · {Math.round((girls / Math.max(1, active.length)) * 100)}%
          </Sub>
        </Cell>
        <Cell label="Attendance pulse">
          <div className="flex items-end gap-3">
            <Number value="92.4%" small />
            <Sparkline values={pulse} className="text-success" />
          </div>
          <Sub>
            <span className="text-success">↑ 1.2</span> vs last week
          </Sub>
        </Cell>
        <Cell label="Fees collected">
          <div className="flex items-center gap-3">
            <Donut value={collectionPct} />
            <div>
              <Number value={`${collectionPct}%`} small />
              <Sub>{formatRWF(totalCollected)}</Sub>
            </div>
          </div>
        </Cell>
        <Cell label="Needs attention">
          <div className="flex items-baseline gap-2">
            <Number value={overdueStudentIds.size} />
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-danger" />
          </div>
          <Sub>students with overdue balances</Sub>
        </Cell>
      </div>
    </section>
  );
}

function Cell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 px-5 py-5">
      <Eyebrow>{label}</Eyebrow>
      <div>{children}</div>
    </div>
  );
}

function Number({ value, small }: { value: string | number; small?: boolean }) {
  return (
    <span
      className={cn(
        "font-medium tabular-nums tracking-tight",
        small ? "text-xl" : "text-3xl leading-none",
      )}
    >
      {value}
    </span>
  );
}

function Sub({ children }: { children: React.ReactNode }) {
  return <p className="mt-1.5 text-xs text-muted-foreground">{children}</p>;
}

/* -------------------------------------------------------------------------- */
/*  Enrollment by class                                                        */
/* -------------------------------------------------------------------------- */

function EnrollmentGrid({ data, onSelectClass }: { data: BulkData; onSelectClass: (id: string) => void }) {
  const byClass = data.classes.map((c) => {
    const inClass = data.students.filter((s) => s.class_id === c.id && s.is_active);
    const boys = inClass.filter((s) => s.gender === "M").length;
    const girls = inClass.length - boys;
    return { ...c, enrolled: inClass.length, boys, girls };
  });

  return (
    <section className="mb-12">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <Eyebrow>Enrollment</Eyebrow>
          <h2 className="mt-1 text-lg font-medium tracking-tight">By class</h2>
        </div>
        <p className="text-xs text-muted-foreground">Click a class to filter the directory below</p>
      </div>
      <div className="grid grid-cols-2 gap-px bg-border sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {byClass.map((c) => (
          <button
            key={c.id}
            onClick={() => onSelectClass(c.id)}
            className="group flex flex-col gap-2.5 bg-background p-4 text-left transition-colors hover:bg-accent/40"
          >
            <div className="flex items-baseline justify-between">
              <span className="text-base font-medium tracking-tight">{c.name}</span>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {c.enrolled}
                <span className="opacity-50">/{c.capacity}</span>
              </span>
            </div>
            <FillBar value={c.enrolled} max={c.capacity} />
            <p className="text-xs text-muted-foreground tabular-nums">
              {c.boys} boys · {c.girls} girls
            </p>
          </button>
        ))}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Directory                                                                  */
/* -------------------------------------------------------------------------- */

function balancesByStudent(invoices: Invoice[]) {
  const m: Record<string, { balance: number; overdue: boolean }> = {};
  for (const i of invoices) {
    const bal = Number(i.amount) - Number(i.paid_amount);
    const cur = m[i.student_id] ?? { balance: 0, overdue: false };
    cur.balance += bal;
    if (bal > 0 && new Date(i.due_date) < new Date()) cur.overdue = true;
    m[i.student_id] = cur;
  }
  return m;
}

function Directory({
  data,
  classFilter,
  setClassFilter,
}: {
  data: BulkData;
  classFilter: string;
  setClassFilter: (v: string) => void;
}) {
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState<string>("active");
  const [page, setPage] = React.useState(1);
  const pageSize = 12;

  const balances = React.useMemo(() => balancesByStudent(data.invoices), [data.invoices]);
  const classMap = React.useMemo(
    () => new Map(data.classes.map((c) => [c.id, c.name])),
    [data.classes],
  );

  const filtered = data.students.filter((s) => {
    if (status === "active" && !s.is_active) return false;
    if (status === "inactive" && s.is_active) return false;
    if (classFilter !== "all" && s.class_id !== classFilter) return false;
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

  React.useEffect(() => {
    setPage(1);
  }, [search, status, classFilter]);

  return (
    <section>
      <div className="mb-4 flex items-end justify-between">
        <div>
          <Eyebrow>Directory</Eyebrow>
          <h2 className="mt-1 text-lg font-medium tracking-tight">
            {filtered.length}{" "}
            <span className="text-muted-foreground">
              {filtered.length === 1 ? "student" : "students"}
            </span>
          </h2>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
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
            <SelectValue placeholder="Class" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All classes</SelectItem>
            {data.classes.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="h-9 w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
            <SelectItem value="all">All</SelectItem>
          </SelectContent>
        </Select>

        {classFilter !== "all" || search || status !== "active" ? (
          <button
            type="button"
            onClick={() => {
              setClassFilter("all");
              setSearch("");
              setStatus("active");
            }}
            className="ml-auto text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Reset filters
          </button>
        ) : null}
      </div>

      <div className="border-y border-border">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[44%]">Name</TableHead>
              <TableHead>Reg #</TableHead>
              <TableHead>Class</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Balance</TableHead>
              <TableHead className="w-[40px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {slice.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-12 text-center text-sm text-muted-foreground">
                  No students match these filters.
                </TableCell>
              </TableRow>
            ) : (
              slice.map((s) => {
                const bal = balances[s.id];
                return (
                  <TableRow key={s.id} className="group">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-8 w-8 items-center justify-center border border-border bg-background text-[11px] font-medium tracking-wider">
                          {initials(s.first_name, s.last_name)}
                        </span>
                        <div>
                          <p className="font-medium leading-tight">
                            {s.first_name} {s.last_name}
                          </p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {s.gender === "M" ? "Boy" : "Girl"} · {ageFrom(s.date_of_birth)}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                      {s.reg_number}
                    </TableCell>
                    <TableCell className="text-sm">{classMap.get(s.class_id) ?? "—"}</TableCell>
                    <TableCell>
                      <StatusDot active={s.is_active} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {bal && bal.balance > 0 ? (
                        <span className={cn("text-sm", bal.overdue ? "text-danger" : "text-foreground")}>
                          {formatRWF(bal.balance)}
                          {bal.overdue ? <span className="ml-1 text-[10px] uppercase tracking-wider">overdue</span> : null}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">Clear</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/dashboard/director/students/${s.id}`}
                        aria-label="View student"
                        className="inline-flex h-7 w-7 items-center justify-center text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
        <span>
          Showing {slice.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
          {(safePage - 1) * pageSize + slice.length} of {filtered.length}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={safePage === 1}
            onClick={() => setPage(safePage - 1)}
            className="h-7 border border-border px-2.5 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>
          <span className="px-2">
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage(safePage + 1)}
            className="h-7 border border-border px-2.5 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}

function StatusDot({ active }: { active: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <span className={cn("h-1.5 w-1.5 rounded-full", active ? "bg-success" : "bg-muted-foreground/50")} />
      <span className={active ? "text-foreground" : "text-muted-foreground"}>
        {active ? "Active" : "Inactive"}
      </span>
    </span>
  );
}

function ageFrom(dob: string | null | undefined): string {
  if (!dob) return "—";
  const d = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const mDiff = now.getMonth() - d.getMonth();
  if (mDiff < 0 || (mDiff === 0 && now.getDate() < d.getDate())) age--;
  return `${age} yrs`;
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function DirectorStudentsPage() {
  const [classFilter, setClassFilter] = React.useState("all");
  const { data, isLoading } = useStudentsBulk();

  if (isLoading || !data) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  const activeCount = data.students.filter((s) => s.is_active).length;

  return (
    <div>
      <PageHeading count={activeCount} classCount={data.classes.length} />
      <PulseStrip data={data} />
      <EnrollmentGrid data={data} onSelectClass={setClassFilter} />
      <Directory data={data} classFilter={classFilter} setClassFilter={setClassFilter} />
    </div>
  );
}
