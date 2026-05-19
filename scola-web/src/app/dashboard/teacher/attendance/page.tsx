"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  GhostButton,
  InkButton,
  Monogram,
  PageIntro,
  PulseCell,
  PulseStrip,
  SectionHeading,
  Stat,
  StatusDot,
  Sub,
} from "@/components/shared/editorial";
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

type Status = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";
const STATUS_OPTIONS: { value: Status; label: string }[] = [
  { value: "PRESENT", label: "Present" },
  { value: "LATE", label: "Late" },
  { value: "ABSENT", label: "Absent" },
  { value: "EXCUSED", label: "Excused" },
];

const STATUS_TONE: Record<Status, "success" | "warning" | "danger" | "neutral"> = {
  PRESENT: "success",
  LATE: "warning",
  ABSENT: "danger",
  EXCUSED: "neutral",
};

interface Bulk {
  classes: SchoolClass[];
  students: Student[];
  subjects: Subject[];
}

function useBulk() {
  return useQuery<Bulk>({
    queryKey: ["teacher", "attendance-bulk"],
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

export default function TeacherAttendancePage() {
  const { data, isLoading } = useBulk();
  const [classId, setClassId] = React.useState<string>("");
  const [subjectId, setSubjectId] = React.useState<string>("");
  const [date, setDate] = React.useState<string>(new Date().toISOString().slice(0, 10));
  const [marks, setMarks] = React.useState<Record<string, Status>>({});

  React.useEffect(() => {
    if (!classId && data?.classes.length) setClassId(data.classes[0].id);
  }, [data, classId]);

  React.useEffect(() => {
    if (!data) return;
    const subs = data.subjects.filter((s) => s.class_id === classId);
    if (subs.length > 0 && !subs.find((s) => s.id === subjectId)) {
      setSubjectId(subs[0].id);
    }
  }, [classId, data, subjectId]);

  if (isLoading || !data) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const roster = data.students
    .filter((s) => s.is_active && s.class_id === classId)
    .sort((a, b) => a.last_name.localeCompare(b.last_name));

  const subjects = data.subjects.filter((s) => s.class_id === classId);

  const present = roster.filter((s) => (marks[s.id] ?? "PRESENT") === "PRESENT").length;
  const late = roster.filter((s) => marks[s.id] === "LATE").length;
  const absent = roster.filter((s) => marks[s.id] === "ABSENT").length;
  const excused = roster.filter((s) => marks[s.id] === "EXCUSED").length;

  function markAll(status: Status) {
    const next: Record<string, Status> = {};
    for (const s of roster) next[s.id] = status;
    setMarks(next);
  }

  async function submit() {
    const total = roster.length;
    if (!subjectId) {
      toast.error("Pick a subject first");
      return;
    }
    // POST each record (best-effort; UI is the source of truth here)
    let saved = 0;
    try {
      await Promise.all(
        roster.map(async (s) => {
          const status = marks[s.id] ?? "PRESENT";
          await api.post("/attendance", {
            student_id: s.id,
            subject_id: subjectId,
            date,
            status,
          });
          saved++;
        }),
      );
      toast.success(`Saved attendance for ${saved}/${total} students`);
    } catch {
      toast.error(`Saved ${saved}/${total} — some records failed`);
    }
  }

  return (
    <div>
      <PageIntro
        eyebrow="Teacher · Daily"
        title="Take attendance"
        subtitle="Mark the roll for a class. Defaults to present; tap to change."
        actions={
          <>
            <GhostButton onClick={() => markAll("PRESENT")}>Mark all present</GhostButton>
            <InkButton onClick={submit}>Save attendance</InkButton>
          </>
        }
      />

      <PulseStrip>
        <PulseCell label="Present">
          <Stat value={present} />
          <Sub>of {roster.length}</Sub>
        </PulseCell>
        <PulseCell label="Late">
          <Stat value={late} />
          <Sub>arrived after start</Sub>
        </PulseCell>
        <PulseCell label="Absent">
          <div className="flex items-baseline gap-2">
            <Stat value={absent} />
            {absent > 0 ? <span className="inline-block h-1.5 w-1.5 rounded-full bg-danger" /> : null}
          </div>
          <Sub>unaccounted</Sub>
        </PulseCell>
        <PulseCell label="Excused">
          <Stat value={excused} />
          <Sub>with reason</Sub>
        </PulseCell>
      </PulseStrip>

      <section>
        <SectionHeading
          eyebrow="Roll call"
          title={`${roster.length} students`}
          aside={
            <div className="flex items-center gap-2">
              <Select value={classId} onValueChange={setClassId}>
                <SelectTrigger className="h-9 w-[120px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {data.classes.sort((a, b) => a.level - b.level).map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={subjectId} onValueChange={setSubjectId}>
                <SelectTrigger className="h-9 w-[160px]">
                  <SelectValue placeholder="Subject" />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-9 border border-input bg-background px-3 text-sm"
              />
            </div>
          }
        />

        {roster.length === 0 ? (
          <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
            No students in this class.
          </p>
        ) : (
          <ul className="border-y border-border divide-y divide-border/60">
            {roster.map((s) => {
              const current = marks[s.id] ?? "PRESENT";
              return (
                <li key={s.id} className="flex items-center gap-3 px-1 py-3">
                  <Monogram first={s.first_name} last={s.last_name} />
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-medium leading-tight">
                      {s.first_name} {s.last_name}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                      {s.reg_number}
                    </p>
                  </div>
                  <div className="flex items-center gap-px bg-border">
                    {STATUS_OPTIONS.map((opt) => {
                      const active = current === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setMarks({ ...marks, [s.id]: opt.value })}
                          className={cn(
                            "h-7 px-3 text-xs font-medium bg-background transition-colors",
                            active
                              ? "bg-foreground text-background"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  <StatusDot tone={STATUS_TONE[current]}>{current.charAt(0)}</StatusDot>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
