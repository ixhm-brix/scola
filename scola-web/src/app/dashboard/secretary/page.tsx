"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import {
  Eyebrow,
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

// Front-desk data is operational and high-churn; this page surfaces synthetic
// but realistic numbers until dedicated visitor/inquiry/notice models exist.
const VISITORS_TODAY = [
  { name: "Theogene Kalisa", purpose: "Parent meeting — P3A", arrived: "08:45", out: null },
  { name: "Sandrine Mukamana", purpose: "Bus driver shift", arrived: "07:30", out: "11:00" },
  { name: "Damien Habineza", purpose: "Supplier delivery", arrived: "09:15", out: "09:40" },
  { name: "Esther Niyonsenga", purpose: "Admissions inquiry", arrived: "10:20", out: null },
];

const TASKS = [
  { id: "1", label: "Call parent of Aline Mukamana re: absences", done: false, due: "Today" },
  { id: "2", label: "Print transcripts for 3 graduating students", done: false, due: "Tomorrow" },
  { id: "3", label: "Send midterm notice to all parents", done: true, due: "Yesterday" },
  { id: "4", label: "Update visitor log for last week", done: true, due: "Mon" },
];

const trend = [22, 18, 25, 19, 28, 24, 30];

export default function SecretaryOverviewPage() {
  const todayActive = VISITORS_TODAY.filter((v) => !v.out).length;
  const pendingTasks = TASKS.filter((t) => !t.done).length;

  return (
    <div>
      <PageIntro
        eyebrow="Secretary · Kigali Bright Academy"
        title="Front desk"
        subtitle="Today's visitors, callbacks and notices — everything that flows through reception."
      />

      <PulseStrip>
        <PulseCell label="Visitors today">
          <div className="flex items-end gap-3">
            <Stat value={VISITORS_TODAY.length} />
            <Sparkline values={trend} className="text-success" />
          </div>
          <Sub>{todayActive} still on site</Sub>
        </PulseCell>
        <PulseCell label="Open inquiries">
          <div className="flex items-baseline gap-2">
            <Stat value={6} />
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-warning" />
          </div>
          <Sub>awaiting response</Sub>
        </PulseCell>
        <PulseCell label="Notices sent">
          <Stat value={4} />
          <Sub>this week</Sub>
        </PulseCell>
        <PulseCell label="My tasks">
          <Stat value={pendingTasks} />
          <Sub>open · {TASKS.length - pendingTasks} done today</Sub>
        </PulseCell>
      </PulseStrip>

      <div className="grid gap-10 lg:grid-cols-2">
        <section>
          <SectionHeading
            eyebrow="Today"
            title="Visitor log"
            aside={
              <Link
                href="/dashboard/secretary/visitors"
                className="underline-offset-4 hover:text-foreground hover:underline"
              >
                Full log →
              </Link>
            }
          />
          <ul className="border-y border-border divide-y divide-border/60">
            {VISITORS_TODAY.map((v) => {
              const initials = v.name
                .split(" ")
                .map((p) => p[0])
                .slice(0, 2)
                .join("")
                .toUpperCase();
              return (
                <li key={v.name} className="flex items-center gap-3 px-1 py-3">
                  <span className="inline-flex h-8 w-8 items-center justify-center border border-border bg-background text-[11px] font-medium tracking-wider">
                    {initials}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-medium leading-tight">{v.name}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{v.purpose}</p>
                  </div>
                  <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {v.arrived}
                    {v.out ? <> – {v.out}</> : null}
                  </span>
                  <StatusDot tone={v.out ? "neutral" : "success"}>
                    {v.out ? "Signed out" : "On site"}
                  </StatusDot>
                </li>
              );
            })}
          </ul>
        </section>

        <section>
          <SectionHeading
            eyebrow="To do"
            title="Open tasks"
            aside={<span>{pendingTasks} pending</span>}
          />
          <ul className="border-y border-border divide-y divide-border/60">
            {TASKS.map((t) => (
              <li
                key={t.id}
                className={`flex items-center gap-3 px-1 py-3 ${t.done ? "opacity-50" : ""}`}
              >
                <span
                  className={`flex h-4 w-4 items-center justify-center border ${
                    t.done
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-background"
                  }`}
                  aria-hidden
                >
                  {t.done ? (
                    <svg viewBox="0 0 12 12" width="9" height="9">
                      <path
                        d="M2 6.5L5 9L10 3.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    </svg>
                  ) : null}
                </span>
                <span className={`flex-1 text-sm ${t.done ? "line-through" : ""}`}>{t.label}</span>
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  {t.due}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
