"use client";

import { useQuery } from "@tanstack/react-query";

import {
  Eyebrow,
  GhostButton,
  InkButton,
  PageIntro,
  PulseCell,
  PulseStrip,
  SectionHeading,
  Stat,
  StatusDot,
  Sub,
} from "@/components/shared/editorial";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn, formatDate } from "@/lib/utils";
import type { Page } from "@/types";

interface AcademicYear {
  id: string;
  school_id: string;
  label: string;
  is_active: boolean;
}
interface Term {
  id: string;
  year_id: string;
  number: number;
  start_date: string;
  end_date: string;
  is_current: boolean;
}

function useYearData() {
  return useQuery({
    queryKey: ["dos", "year-bulk"],
    queryFn: async () => {
      const [years, terms] = await Promise.all([
        api.get<Page<AcademicYear>>("/academic-years", { params: { page: 1, limit: 20 } }),
        api.get<Page<Term>>("/terms", { params: { page: 1, limit: 50 } }),
      ]);
      return { years: years.data.data, terms: terms.data.data };
    },
  });
}

function daysBetween(a: string, b: string): number {
  return Math.max(0, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86_400_000));
}

export default function AcademicYearPage() {
  const { data, isLoading } = useYearData();
  if (isLoading || !data) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const activeYear = data.years.find((y) => y.is_active) ?? data.years[0];
  const yearTerms = activeYear
    ? data.terms.filter((t) => t.year_id === activeYear.id).sort((a, b) => a.number - b.number)
    : [];
  const currentTerm = yearTerms.find((t) => t.is_current);

  const today = new Date();
  let yearProgress = 0;
  if (yearTerms.length) {
    const start = new Date(yearTerms[0].start_date);
    const end = new Date(yearTerms[yearTerms.length - 1].end_date);
    const span = end.getTime() - start.getTime();
    yearProgress =
      span > 0 ? Math.min(100, Math.max(0, ((today.getTime() - start.getTime()) / span) * 100)) : 0;
  }

  return (
    <div>
      <PageIntro
        eyebrow="DOS · Calendar"
        title="Academic year"
        subtitle="The current year, its terms, and how far through it we are."
        actions={
          <>
            <GhostButton>Archive year</GhostButton>
            <InkButton>New year</InkButton>
          </>
        }
      />

      <PulseStrip>
        <PulseCell label="Active year">
          <Stat value={activeYear?.label ?? "—"} small />
          <Sub>set as current</Sub>
        </PulseCell>
        <PulseCell label="Terms">
          <Stat value={yearTerms.length} />
          <Sub>{currentTerm ? `term ${currentTerm.number} in progress` : "none in progress"}</Sub>
        </PulseCell>
        <PulseCell label="Year progress">
          <div className="flex items-baseline gap-2">
            <Stat value={`${Math.round(yearProgress)}%`} small />
          </div>
          <div className="mt-3 h-[3px] w-full bg-foreground/10">
            <div className="h-full bg-foreground/70" style={{ width: `${yearProgress}%` }} />
          </div>
        </PulseCell>
        <PulseCell label="Archived years">
          <Stat value={data.years.filter((y) => !y.is_active).length} />
          <Sub>in archive</Sub>
        </PulseCell>
      </PulseStrip>

      <section>
        <SectionHeading
          eyebrow="Schedule"
          title="Terms"
          aside={activeYear ? <span>{activeYear.label}</span> : null}
        />
        {yearTerms.length === 0 ? (
          <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
            No terms scheduled for this year.
          </p>
        ) : (
          <ul className="border-y border-border divide-y divide-border/60">
            {yearTerms.map((t) => {
              const start = new Date(t.start_date);
              const end = new Date(t.end_date);
              const span = daysBetween(t.start_date, t.end_date);
              const fromStart = daysBetween(t.start_date, today.toISOString());
              const progress = today < start ? 0 : today > end ? 100 : Math.round((fromStart / Math.max(1, span)) * 100);
              const state =
                today < start ? "upcoming" : today > end ? "completed" : "current";
              return (
                <li
                  key={t.id}
                  className={cn(
                    "grid grid-cols-[80px_1fr_auto] items-center gap-6 px-1 py-4",
                    state === "completed" && "opacity-60",
                  )}
                >
                  <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground tabular-nums">
                    Term {t.number}
                  </span>
                  <div>
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="text-muted-foreground tabular-nums">
                        {formatDate(t.start_date)} — {formatDate(t.end_date)}
                      </span>
                      <span className="text-muted-foreground tabular-nums">{span} days</span>
                    </div>
                    <div className="mt-2 h-[3px] w-full bg-foreground/10">
                      <div
                        className={cn(
                          "h-full",
                          state === "current" ? "bg-foreground" : "bg-foreground/40",
                        )}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                  {state === "current" ? (
                    <StatusDot tone="success">In progress</StatusDot>
                  ) : state === "upcoming" ? (
                    <StatusDot tone="warning">Upcoming</StatusDot>
                  ) : (
                    <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      Completed
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="mt-12">
        <SectionHeading eyebrow="Archive" title="All academic years" />
        <ul className="border-y border-border divide-y divide-border/60">
          {data.years
            .sort((a, b) => (a.label < b.label ? 1 : -1))
            .map((y) => (
              <li
                key={y.id}
                className="grid grid-cols-[1fr_auto_auto] items-center gap-6 px-1 py-3 text-sm"
              >
                <span className="font-medium">{y.label}</span>
                <span className="text-xs text-muted-foreground">
                  {data.terms.filter((t) => t.year_id === y.id).length} terms
                </span>
                <StatusDot tone={y.is_active ? "success" : "neutral"}>
                  {y.is_active ? "Active" : "Archived"}
                </StatusDot>
              </li>
            ))}
        </ul>
      </section>
    </div>
  );
}
