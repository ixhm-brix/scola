"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowUpRight, Plus, Search } from "lucide-react";

import {
  Donut,
  FillBar,
  GhostButton,
  InkButton,
  PageIntro,
  PulseCell,
  PulseStrip,
  SectionHeading,
  SplitBar,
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
import { cn } from "@/lib/utils";
import type { Page, SchoolClass, Student, Subject } from "@/types";

/* -------------------------------------------------------------------------- */
/*  Data                                                                       */
/* -------------------------------------------------------------------------- */

interface Bulk {
  classes: SchoolClass[];
  students: Student[];
  subjects: Subject[];
}

function useClassesBulk() {
  return useQuery<Bulk>({
    queryKey: ["director", "classes-bulk"],
    queryFn: async () => {
      const [classes, students, subjects] = await Promise.all([
        api.get<Page<SchoolClass>>("/classes", { params: { page: 1, limit: 100 } }),
        api.get<Page<Student>>("/students", { params: { page: 1, limit: 500 } }),
        api.get<Page<Subject>>("/subjects", { params: { page: 1, limit: 1000 } }),
      ]);
      return {
        classes: classes.data.data,
        students: students.data.data,
        subjects: subjects.data.data,
      };
    },
  });
}

/* -------------------------------------------------------------------------- */
/*  Derivations                                                                */
/* -------------------------------------------------------------------------- */

interface ClassDetail {
  id: string;
  name: string;
  level: number;
  capacity: number;
  stream: "primary" | "secondary";
  enrolled: number;
  boys: number;
  girls: number;
  subjectCount: number;
}

function deriveDetails(b: Bulk): ClassDetail[] {
  const studentsByClass = new Map<string, Student[]>();
  for (const s of b.students) {
    if (!s.is_active) continue;
    const list = studentsByClass.get(s.class_id) ?? [];
    list.push(s);
    studentsByClass.set(s.class_id, list);
  }
  const subjectsByClass = new Map<string, number>();
  for (const s of b.subjects) {
    subjectsByClass.set(s.class_id, (subjectsByClass.get(s.class_id) ?? 0) + 1);
  }
  return b.classes
    .map((c) => {
      const list = studentsByClass.get(c.id) ?? [];
      const boys = list.filter((s) => s.gender === "M").length;
      return {
        id: c.id,
        name: c.name,
        level: c.level,
        capacity: c.capacity,
        stream: c.level <= 6 ? "primary" : "secondary",
        enrolled: list.length,
        boys,
        girls: list.length - boys,
        subjectCount: subjectsByClass.get(c.id) ?? 0,
      } as ClassDetail;
    })
    .sort((a, b) => a.level - b.level);
}

/* -------------------------------------------------------------------------- */
/*  Class tile                                                                 */
/* -------------------------------------------------------------------------- */

function ClassTile({ c }: { c: ClassDetail }) {
  const capacityPct = c.capacity > 0 ? Math.round((c.enrolled / c.capacity) * 100) : 0;
  return (
    <Link
      href={`/dashboard/director/students?class=${c.id}`}
      className="group flex flex-col gap-4 bg-background p-5 transition-colors hover:bg-accent/40"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xl font-medium tracking-tight">{c.name}</p>
          <p className="mt-0.5 text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            {c.stream} · level {c.level}
          </p>
        </div>
        <ArrowUpRight
          className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
          aria-hidden
        />
      </div>

      <div>
        <div className="flex items-baseline justify-between text-xs tabular-nums">
          <span className="text-muted-foreground">Enrolment</span>
          <span>
            <span className="font-medium text-foreground">{c.enrolled}</span>
            <span className="text-muted-foreground">/{c.capacity}</span>
            <span className="ml-2 text-muted-foreground">{capacityPct}%</span>
          </span>
        </div>
        <div className="mt-2">
          <FillBar value={c.enrolled} max={c.capacity} />
        </div>
      </div>

      <div>
        <div className="flex items-baseline justify-between text-xs tabular-nums">
          <span className="text-muted-foreground">Composition</span>
          <span className="text-foreground/80">
            {c.boys} boys · {c.girls} girls
          </span>
        </div>
        <div className="mt-2">
          <SplitBar a={c.boys} b={c.girls} />
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-border/60 pt-3 text-xs">
        <span className="text-muted-foreground">
          {c.subjectCount} {c.subjectCount === 1 ? "subject" : "subjects"}
        </span>
        {c.enrolled === 0 ? (
          <StatusDot tone="warning">Empty</StatusDot>
        ) : capacityPct > 90 ? (
          <StatusDot tone="warning">Near capacity</StatusDot>
        ) : (
          <StatusDot tone="success">Healthy</StatusDot>
        )}
      </div>
    </Link>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function ClassesPage() {
  const { data, isLoading } = useClassesBulk();
  const [search, setSearch] = React.useState("");
  const [stream, setStream] = React.useState<string>("all");

  if (isLoading || !data) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  const details = deriveDetails(data);
  const totalCapacity = details.reduce((s, c) => s + c.capacity, 0);
  const totalEnrolled = details.reduce((s, c) => s + c.enrolled, 0);
  const utilization = totalCapacity > 0 ? Math.round((totalEnrolled / totalCapacity) * 100) : 0;
  const totalSubjects = details.reduce((s, c) => s + c.subjectCount, 0);

  const primary = details.filter((c) => c.stream === "primary");
  const secondary = details.filter((c) => c.stream === "secondary");
  const primaryEnrolled = primary.reduce((s, c) => s + c.enrolled, 0);
  const secondaryEnrolled = secondary.reduce((s, c) => s + c.enrolled, 0);

  const filtered = details.filter((c) => {
    if (stream !== "all" && c.stream !== stream) return false;
    if (search && !c.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div>
      <PageIntro
        eyebrow="Director · Academic"
        title="Classes"
        subtitle="Capacity, composition and subject coverage across every class."
        actions={
          <>
            <GhostButton>Export</GhostButton>
            <InkButton>
              <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
              New class
            </InkButton>
          </>
        }
      />

      <PulseStrip>
        <PulseCell label="Active classes">
          <Stat value={details.length} />
          <Sub>
            {primary.length} primary · {secondary.length} secondary
          </Sub>
        </PulseCell>
        <PulseCell label="Total enrolment">
          <Stat value={totalEnrolled} />
          <Sub>active students</Sub>
        </PulseCell>
        <PulseCell label="Utilization">
          <div className="flex items-center gap-3">
            <Donut value={utilization} tone="auto" />
            <div>
              <Stat value={`${utilization}%`} small />
              <Sub>
                of {totalCapacity} seats
              </Sub>
            </div>
          </div>
        </PulseCell>
        <PulseCell label="Subjects">
          <Stat value={totalSubjects} />
          <Sub>
            avg {details.length > 0 ? Math.round(totalSubjects / details.length) : 0} per class
          </Sub>
        </PulseCell>
      </PulseStrip>

      {/* Primary / Secondary breakdown */}
      <section className="mb-12">
        <SectionHeading eyebrow="Streams" title="Primary & secondary" />
        <div className="grid gap-px bg-border sm:grid-cols-2">
          <StreamCard
            label="Primary"
            range="P1 – P6"
            classes={primary.length}
            enrolled={primaryEnrolled}
            capacity={primary.reduce((s, c) => s + c.capacity, 0)}
          />
          <StreamCard
            label="Secondary"
            range="S1 – S6"
            classes={secondary.length}
            enrolled={secondaryEnrolled}
            capacity={secondary.reduce((s, c) => s + c.capacity, 0)}
          />
        </div>
      </section>

      {/* Class grid */}
      <section>
        <SectionHeading
          eyebrow="Directory"
          title={
            <>
              {filtered.length}{" "}
              <span className="text-muted-foreground">
                {filtered.length === 1 ? "class" : "classes"}
              </span>
            </>
          }
        />

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by class name"
              className="h-9 pl-9"
            />
          </div>
          <Select value={stream} onValueChange={setStream}>
            <SelectTrigger className="h-9 w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All streams</SelectItem>
              <SelectItem value="primary">Primary only</SelectItem>
              <SelectItem value="secondary">Secondary only</SelectItem>
            </SelectContent>
          </Select>
          {stream !== "all" || search ? (
            <button
              type="button"
              onClick={() => {
                setStream("all");
                setSearch("");
              }}
              className="ml-auto text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Reset filters
            </button>
          ) : null}
        </div>

        {filtered.length === 0 ? (
          <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
            No classes match these filters.
          </p>
        ) : (
          <div
            className={cn(
              "grid gap-px bg-border",
              "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
            )}
          >
            {filtered.map((c) => (
              <ClassTile key={c.id} c={c} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Sub-components                                                             */
/* -------------------------------------------------------------------------- */

function StreamCard({
  label,
  range,
  classes,
  enrolled,
  capacity,
}: {
  label: string;
  range: string;
  classes: number;
  enrolled: number;
  capacity: number;
}) {
  const pct = capacity > 0 ? Math.round((enrolled / capacity) * 100) : 0;
  return (
    <div className="bg-background p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            {label}
          </p>
          <p className="mt-1 text-lg font-medium tracking-tight">{range}</p>
        </div>
        <div className="text-right tabular-nums">
          <p className="text-2xl font-medium leading-none">{enrolled}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            of {capacity} seats · {pct}%
          </p>
        </div>
      </div>
      <div className="mt-4">
        <FillBar value={enrolled} max={capacity} />
      </div>
      <p className="mt-3 text-xs text-muted-foreground tabular-nums">
        {classes} {classes === 1 ? "class" : "classes"}
      </p>
    </div>
  );
}
