"use client";

import * as React from "react";
import { Plus, Pin } from "lucide-react";
import { toast } from "sonner";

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

type Audience = "all" | "parents" | "staff" | "students";
type State = "draft" | "scheduled" | "published" | "expired";

interface Notice {
  id: string;
  title: string;
  body: string;
  audience: Audience;
  state: State;
  publishedAt: string | null;
  expiresAt: string | null;
  pinned: boolean;
  readBy: number;
  total: number;
}

const SEED: Notice[] = [
  {
    id: "1",
    title: "Mid-term break: 27 May – 2 June",
    body: "School closes Friday 27 May at 13:00. Resumption Monday 3 June at 07:30. Boarders' bus leaves at 14:00.",
    audience: "all",
    state: "published",
    publishedAt: "2026-05-14",
    expiresAt: "2026-06-03",
    pinned: true,
    readBy: 286,
    total: 312,
  },
  {
    id: "2",
    title: "PTA meeting — Saturday 14:00",
    body: "All parents of P1–P3 students are invited to the term PTA meeting in the main hall.",
    audience: "parents",
    state: "published",
    publishedAt: "2026-05-13",
    expiresAt: "2026-05-18",
    pinned: false,
    readBy: 142,
    total: 180,
  },
  {
    id: "3",
    title: "Staff workshop on CBC pedagogy",
    body: "Mandatory workshop for teaching staff on Saturday 25 May, 09:00 – 13:00 in the staff room.",
    audience: "staff",
    state: "scheduled",
    publishedAt: "2026-05-18",
    expiresAt: "2026-05-26",
    pinned: false,
    readBy: 0,
    total: 12,
  },
  {
    id: "4",
    title: "Sports day — provisional schedule",
    body: "Initial drafts of the inter-house competition schedule are ready for review.",
    audience: "staff",
    state: "draft",
    publishedAt: null,
    expiresAt: null,
    pinned: false,
    readBy: 0,
    total: 12,
  },
];

const AUDIENCE_LABEL: Record<Audience, string> = {
  all: "Everyone",
  parents: "Parents",
  staff: "Staff",
  students: "Students",
};

const STATE_TONE: Record<State, "success" | "warning" | "neutral" | "danger"> = {
  published: "success",
  scheduled: "warning",
  draft: "neutral",
  expired: "danger",
};
const STATE_LABEL: Record<State, string> = {
  published: "Live",
  scheduled: "Scheduled",
  draft: "Draft",
  expired: "Expired",
};

export default function NoticesPage() {
  const [items, setItems] = React.useState<Notice[]>(SEED);
  const [filter, setFilter] = React.useState<"all" | State>("all");

  function togglePin(id: string) {
    setItems((it) => it.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)));
    toast.success("Pin toggled");
  }

  const published = items.filter((n) => n.state === "published").length;
  const scheduled = items.filter((n) => n.state === "scheduled").length;
  const drafts = items.filter((n) => n.state === "draft").length;
  const totalReads = items.reduce((s, n) => s + n.readBy, 0);

  const sorted = [...items].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return (b.publishedAt ?? "0") < (a.publishedAt ?? "0") ? -1 : 1;
  });

  const filtered = sorted.filter((n) => filter === "all" || n.state === filter);

  return (
    <div>
      <PageIntro
        eyebrow="Secretary · Bulletin"
        title="Notices"
        subtitle="The school's bulletin board — what's pinned, what's live, what's coming."
        actions={
          <InkButton>
            <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
            New notice
          </InkButton>
        }
      />

      <PulseStrip>
        <PulseCell label="Live">
          <Stat value={published} />
          <Sub>currently visible</Sub>
        </PulseCell>
        <PulseCell label="Scheduled">
          <Stat value={scheduled} />
          <Sub>posting later</Sub>
        </PulseCell>
        <PulseCell label="Drafts">
          <Stat value={drafts} />
          <Sub>not yet posted</Sub>
        </PulseCell>
        <PulseCell label="Reads">
          <Stat value={totalReads} />
          <Sub>cumulative</Sub>
        </PulseCell>
      </PulseStrip>

      <section>
        <SectionHeading
          eyebrow="Bulletin"
          title="All notices"
          aside={
            <div className="flex items-center gap-1 border border-border p-0.5 text-xs">
              {(["all", "published", "scheduled", "draft"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setFilter(s)}
                  className={cn(
                    "h-7 px-2.5 transition-colors",
                    filter === s
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {s === "all" ? "All" : STATE_LABEL[s]}
                </button>
              ))}
            </div>
          }
        />

        {filtered.length === 0 ? (
          <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
            Nothing in this view.
          </p>
        ) : (
          <ul className="grid gap-px bg-border md:grid-cols-2">
            {filtered.map((n) => {
              const readPct = n.total > 0 ? Math.round((n.readBy / n.total) * 100) : 0;
              return (
                <li
                  key={n.id}
                  className={cn(
                    "flex flex-col gap-3 bg-background p-5",
                    n.state === "draft" && "opacity-80",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {n.pinned ? <Pin className="h-3.5 w-3.5 text-foreground" aria-hidden /> : null}
                        <Eyebrow>{AUDIENCE_LABEL[n.audience]}</Eyebrow>
                      </div>
                      <p className="mt-2 text-base font-medium leading-snug tracking-tight">
                        {n.title}
                      </p>
                      <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{n.body}</p>
                    </div>
                    <StatusDot tone={STATE_TONE[n.state]}>{STATE_LABEL[n.state]}</StatusDot>
                  </div>

                  <div className="flex items-center justify-between border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
                    <span className="tabular-nums">
                      {n.publishedAt ?? "—"}
                      {n.expiresAt ? <> → {n.expiresAt}</> : null}
                    </span>
                    {n.state === "published" ? (
                      <span className="tabular-nums">
                        {n.readBy}/{n.total} read · {readPct}%
                      </span>
                    ) : (
                      <span>{n.state === "scheduled" ? "Auto-publishes" : "Not posted"}</span>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <GhostButton onClick={() => togglePin(n.id)} className="h-7 text-xs">
                      {n.pinned ? "Unpin" : "Pin"}
                    </GhostButton>
                    <GhostButton className="h-7 text-xs">Edit</GhostButton>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
