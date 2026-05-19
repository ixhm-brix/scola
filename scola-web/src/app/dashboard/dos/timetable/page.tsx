"use client";

import * as React from "react";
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

// Mock slot data — wire to a real Timetable model when available
const SAMPLE = [
  { day: 0, period: 0, subject: "Mathematics", className: "P3A", teacher: "A. Mukamana" },
  { day: 0, period: 1, subject: "English", className: "P3A", teacher: "A. Mukamana" },
  { day: 0, period: 2, subject: "Science", className: "P3A", teacher: "A. Mukamana" },
  { day: 0, period: 3, subject: "Mathematics", className: "P4A", teacher: "A. Mukamana" },
  { day: 1, period: 0, subject: "English", className: "P4A", teacher: "A. Mukamana" },
  { day: 1, period: 2, subject: "Kinyarwanda", className: "P3A", teacher: "A. Mukamana" },
  { day: 1, period: 4, subject: "Mathematics", className: "P3A", teacher: "A. Mukamana" },
  { day: 2, period: 0, subject: "Science", className: "P4A", teacher: "A. Mukamana" },
  { day: 2, period: 1, subject: "Social Studies", className: "P3A", teacher: "A. Mukamana" },
  { day: 3, period: 0, subject: "Mathematics", className: "P3A", teacher: "A. Mukamana" },
  { day: 3, period: 3, subject: "English", className: "P3A", teacher: "A. Mukamana" },
  { day: 4, period: 1, subject: "Science", className: "P3A", teacher: "A. Mukamana" },
  { day: 4, period: 4, subject: "Mathematics", className: "P4A", teacher: "A. Mukamana" },
];

const TOTAL_SLOTS = DAYS.length * PERIODS.length;

export default function DOSTimetablePage() {
  const filled = SAMPLE.length;
  const coverage = Math.round((filled / TOTAL_SLOTS) * 100);

  return (
    <div>
      <PageIntro
        eyebrow="DOS · Schedule"
        title="Timetable"
        subtitle="Master schedule across the week — Mon to Fri, 7 periods a day."
        actions={
          <>
            <GhostButton>Print</GhostButton>
            <InkButton>Publish</InkButton>
          </>
        }
      />

      <PulseStrip>
        <PulseCell label="Slots filled">
          <Stat value={filled} />
          <Sub>of {TOTAL_SLOTS} available</Sub>
        </PulseCell>
        <PulseCell label="Coverage">
          <div className="flex items-baseline gap-2">
            <Stat value={`${coverage}%`} small />
          </div>
          <div className="mt-3 h-[3px] w-full bg-foreground/10">
            <div className="h-full bg-foreground/70" style={{ width: `${coverage}%` }} />
          </div>
        </PulseCell>
        <PulseCell label="Periods / day">
          <Stat value={PERIODS.length} />
          <Sub>2 morning · 5 main</Sub>
        </PulseCell>
        <PulseCell label="Working days">
          <Stat value={DAYS.length} />
          <Sub>Monday – Friday</Sub>
        </PulseCell>
      </PulseStrip>

      <section>
        <SectionHeading
          eyebrow="Week view"
          title="Master schedule"
          aside={
            <span className="inline-flex items-center gap-2">
              <StatusDot tone="warning">Draft</StatusDot>
              <span>not yet published</span>
            </span>
          }
        />

        <div className="overflow-x-auto">
          <div className="min-w-[900px]">
            <div className="grid grid-cols-[110px_repeat(5,1fr)] gap-px bg-border text-xs">
              <div className="bg-background px-2 py-2 text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
                Period
              </div>
              {DAYS.map((d) => (
                <div
                  key={d}
                  className="bg-background px-3 py-2 text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground"
                >
                  {d}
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
                    const slot = SAMPLE.find((s) => s.day === di && s.period === pi);
                    return (
                      <div
                        key={`${di}-${pi}`}
                        className={cn(
                          "min-h-[64px] bg-background px-3 py-2",
                          slot ? "" : "bg-background/40",
                        )}
                      >
                        {slot ? (
                          <>
                            <p className="text-xs font-medium leading-tight">{slot.subject}</p>
                            <p className="mt-1 text-[10.5px] text-muted-foreground">
                              {slot.className} · {slot.teacher}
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
        <SectionHeading eyebrow="Notes" title="What's missing" />
        <ul className="border-y border-border divide-y divide-border/60 text-sm">
          <li className="flex items-center justify-between px-1 py-3">
            <span>Secondary stream (S1–S6) not yet drafted</span>
            <StatusDot tone="warning">Action needed</StatusDot>
          </li>
          <li className="flex items-center justify-between px-1 py-3">
            <span>Friday afternoon periods unassigned</span>
            <StatusDot tone="warning">Gaps</StatusDot>
          </li>
          <li className="flex items-center justify-between px-1 py-3">
            <span>Awaiting director approval</span>
            <StatusDot tone="neutral">Pending</StatusDot>
          </li>
        </ul>
      </section>
    </div>
  );
}
