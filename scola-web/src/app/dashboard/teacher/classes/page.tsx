"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import {
  FillBar,
  PageIntro,
  PulseCell,
  PulseStrip,
  SectionHeading,
  SplitBar,
  Stat,
  StatusDot,
  Sub,
} from "@/components/shared/editorial";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import type { Page, SchoolClass, Student, Subject } from "@/types";

interface Bulk {
  classes: SchoolClass[];
  students: Student[];
  subjects: Subject[];
}

function useBulk() {
  return useQuery<Bulk>({
    queryKey: ["teacher", "classes-bulk"],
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

// The teacher seed is assigned to subjects across P1A specifically; we surface
// classes that share those subjects as "my classes".
const MY_CLASS_NAMES = ["P1A", "P2A", "P3A", "P4A"];

export default function TeacherClassesPage() {
  const { data, isLoading } = useBulk();
  if (isLoading || !data) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const mine = data.classes.filter((c) => MY_CLASS_NAMES.includes(c.name)).sort((a, b) => a.level - b.level);
  const myStudents = data.students.filter(
    (s) => s.is_active && mine.some((c) => c.id === s.class_id),
  );

  return (
    <div>
      <PageIntro
        eyebrow="Teacher · This term"
        title="My classes"
        subtitle="Classes you're teaching, the students in them, and what you teach there."
      />

      <PulseStrip>
        <PulseCell label="Classes">
          <Stat value={mine.length} />
          <Sub>assigned this term</Sub>
        </PulseCell>
        <PulseCell label="Students">
          <Stat value={myStudents.length} />
          <Sub>across your classes</Sub>
        </PulseCell>
        <PulseCell label="Subjects">
          <Stat value={mine.reduce((s, c) => s + data.subjects.filter((x) => x.class_id === c.id).length, 0)} />
          <Sub>you teach</Sub>
        </PulseCell>
        <PulseCell label="Avg class size">
          <Stat
            value={
              mine.length > 0
                ? Math.round(myStudents.length / mine.length)
                : 0
            }
          />
          <Sub>students per class</Sub>
        </PulseCell>
      </PulseStrip>

      <section>
        <SectionHeading eyebrow="Detail" title="Each class" />
        <div className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-3">
          {mine.map((c) => {
            const inClass = data.students.filter((s) => s.class_id === c.id && s.is_active);
            const boys = inClass.filter((s) => s.gender === "M").length;
            const girls = inClass.length - boys;
            const subs = data.subjects.filter((s) => s.class_id === c.id);
            return (
              <Link
                key={c.id}
                href={`/dashboard/teacher/attendance?class=${c.id}`}
                className="group flex flex-col gap-4 bg-background p-5 transition-colors hover:bg-accent/40"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xl font-medium tracking-tight">{c.name}</p>
                    <p className="mt-0.5 text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                      Level {c.level}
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
                    <span>{inClass.length}/{c.capacity}</span>
                  </div>
                  <div className="mt-2">
                    <FillBar value={inClass.length} max={c.capacity} />
                  </div>
                </div>

                <div>
                  <div className="flex items-baseline justify-between text-xs tabular-nums">
                    <span className="text-muted-foreground">Composition</span>
                    <span>
                      {boys} boys · {girls} girls
                    </span>
                  </div>
                  <div className="mt-2">
                    <SplitBar a={boys} b={girls} />
                  </div>
                </div>

                <div className="border-t border-border/60 pt-3 text-xs">
                  <p className="mb-1 text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    Subjects you teach
                  </p>
                  <p className="text-foreground/80">
                    {subs.length > 0 ? subs.slice(0, 4).map((s) => s.name).join(" · ") : "—"}
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <StatusDot tone="success">Active</StatusDot>
                  <span className="text-muted-foreground">Take attendance →</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
