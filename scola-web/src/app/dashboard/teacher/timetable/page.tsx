"use client";

import * as React from "react";
import {
  PageIntro,
  PulseCell,
  PulseStrip,
  SectionHeading,
  Stat,
  StatusDot,
  Sub,
} from "@/components/shared/editorial";
import { cn } from "@/lib/utils";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const PERIODS = [
  { time: "08:00–08:40", label: "Period 1" },
  { time: "08:45–09:25", label: "Period 2" },
  { time: "09:30–10:10", label: "Period 3" },
  { time: "10:30–11:10", label: "Period 4" },
  { time: "11:15–11:55", label: "Period 5" },
  { time: "13:00–13:40", label: "Period 6" },
  { time: "13:45–14:25", label: "Period 7" },
];

// Teacher-scoped schedule (synthetic; wire to a real model when added).
const MY_SCHEDULE = [
  { day: 0, period: 0, subject: "Mathematics", className: "P3A" },
  { day: 0, period: 1, subject: "English", className: "P3A" },
  { day: 0, period: 2, subject: "Science", className: "P3A" },
  { day: 0, period: 3, subject: "Mathematics", className: "P4A" },
  { day: 1, period: 0, subject: "English", className: "P4A" },
  { day: 1, period: 2, subject: "Kinyarwanda", className: "P3A" },
  { day: 1, period: 4, subject: "Mathematics", className: "P3A" },
  { day: 2, period: 0, subject: "Science", className: "P4A" },
  { day: 2, period: 1, subject: "Social Studies", className: "P3A" },
  { day: 3, period: 0, subject: "Mathematics", className: "P3A" },
  { day: 3, period: 3, subject: "English", className: "P3A" },
  { day: 4, period: 1, subject: "Science", className: "P3A" },
  { day: 4, period: 4, subject: "Mathematics", className: "P4A" },
];

const todayIdx = (new Date().getDay() + 6) % 7; // 0=Mon

export default function TeacherTimetablePage() {
  const lessonsThisWeek = MY_SCHEDULE.length;
  const lessonsToday = MY_SCHEDULE.filter((s) => s.day === todayIdx).length;

  return (
    <div>
      <PageIntro
        eyebrow="Teacher · Schedule"
        title="My timetable"
        subtitle="Your week at a glance — every lesson, every class."
      />

      <PulseStrip>
        <PulseCell label="Lessons this week">
          <Stat value={lessonsThisWeek} />
          <Sub>across {new Set(MY_SCHEDULE.map((s) => s.className)).size} classes</Sub>
        </PulseCell>
        <PulseCell label="Today">
          <Stat value={lessonsToday} />
          <Sub>{lessonsToday === 1 ? "lesson" : "lessons"}</Sub>
        </PulseCell>
        <PulseCell label="Earliest">
          <Stat value="08:00" small />
          <Sub>first period start</Sub>
        </PulseCell>
        <PulseCell label="Latest">
          <Stat value="14:25" small />
          <Sub>last period end</Sub>
        </PulseCell>
      </PulseStrip>

      <section>
        <SectionHeading
          eyebrow="Week view"
          title="Your schedule"
          aside={<span>{DAYS[todayIdx] ?? "Weekend"} highlighted</span>}
        />
        <div className="overflow-x-auto">
          <div className="min-w-[900px]">
            <div className="grid grid-cols-[110px_repeat(5,1fr)] gap-px bg-border text-xs">
              <div className="bg-background px-2 py-2 text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
                Period
              </div>
              {DAYS.map((d, di) => (
                <div
                  key={d}
                  className={cn(
                    "bg-background px-3 py-2 text-[10.5px] uppercase tracking-[0.18em]",
                    di === todayIdx ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {d}
                  {di === todayIdx ? <span className="ml-2 text-foreground/60">·  today</span> : null}
                </div>
              ))}

              {PERIODS.map((p, pi) => (
                <React.Fragment key={p.label}>
                  <div className="bg-background px-2 py-3">
                    <p className="font-medium">{p.label}</p>
                    <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground tabular-nums">
                      {p.time}
                    </p>
                  </div>
                  {DAYS.map((_, di) => {
                    const slot = MY_SCHEDULE.find((s) => s.day === di && s.period === pi);
                    return (
                      <div
                        key={`${di}-${pi}`}
                        className={cn(
                          "min-h-[64px] bg-background px-3 py-2",
                          slot && di === todayIdx ? "border-l-2 border-foreground" : "",
                          !slot && "bg-background/40",
                        )}
                      >
                        {slot ? (
                          <>
                            <p className="text-xs font-medium leading-tight">{slot.subject}</p>
                            <p className="mt-1 text-[10.5px] text-muted-foreground">
                              {slot.className}
                            </p>
                          </>
                        ) : (
                          <span className="text-[10.5px] text-muted-foreground/60">—</span>
                        )}
                      </div>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mt-10">
        <SectionHeading eyebrow="Today" title="Up next" />
        <ul className="border-y border-border divide-y divide-border/60">
          {MY_SCHEDULE.filter((s) => s.day === todayIdx).map((s) => (
            <li
              key={`${s.day}-${s.period}`}
              className="grid grid-cols-[110px_1fr_auto] items-center gap-4 px-1 py-3 text-sm"
            >
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground tabular-nums">
                {PERIODS[s.period].time}
              </span>
              <div>
                <p className="font-medium leading-tight">{s.subject}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{s.className}</p>
              </div>
              <StatusDot tone="neutral">{PERIODS[s.period].label}</StatusDot>
            </li>
          ))}
          {MY_SCHEDULE.filter((s) => s.day === todayIdx).length === 0 ? (
            <li className="py-10 text-center text-sm text-muted-foreground">
              No lessons today — enjoy the break.
            </li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}
