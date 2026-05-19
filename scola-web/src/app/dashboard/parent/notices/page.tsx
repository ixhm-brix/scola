"use client";

import { Pin } from "lucide-react";

import {
  Eyebrow,
  PageIntro,
  PulseCell,
  PulseStrip,
  SectionHeading,
  Stat,
  StatusDot,
  Sub,
} from "@/components/shared/editorial";
import { cn } from "@/lib/utils";

// Synthetic until a Notice backend exists. Same data shape will plug in directly.
interface ParentNotice {
  id: string;
  title: string;
  body: string;
  audience: "all" | "parents" | "class";
  publishedAt: string;
  pinned: boolean;
  read: boolean;
}

const NOTICES: ParentNotice[] = [
  {
    id: "1",
    title: "Mid-term break: 27 May – 2 June",
    body: "School closes Friday 27 May at 13:00. Resumption Monday 3 June at 07:30. Boarders' bus leaves at 14:00.",
    audience: "all",
    publishedAt: "2026-05-14",
    pinned: true,
    read: false,
  },
  {
    id: "2",
    title: "PTA meeting — Saturday 14:00",
    body: "All parents of P1–P3 students are invited to the term PTA meeting in the main hall. Tea will be served at 16:00.",
    audience: "parents",
    publishedAt: "2026-05-13",
    pinned: false,
    read: false,
  },
  {
    id: "3",
    title: "Reminder: school fees due Friday",
    body: "Kindly settle outstanding balances by end of week to avoid disruption to your child's classes.",
    audience: "parents",
    publishedAt: "2026-05-10",
    pinned: false,
    read: true,
  },
  {
    id: "4",
    title: "Sports day — invite",
    body: "Inter-house sports competition this Saturday 09:00–14:00. Parents are welcome to attend and cheer.",
    audience: "all",
    publishedAt: "2026-05-06",
    pinned: false,
    read: true,
  },
];

export default function ParentNoticesPage() {
  const unread = NOTICES.filter((n) => !n.read).length;
  const pinned = NOTICES.filter((n) => n.pinned);
  const rest = NOTICES.filter((n) => !n.pinned);

  return (
    <div>
      <PageIntro
        eyebrow="Family · School"
        title="Notices"
        subtitle="Announcements from Kigali Bright Academy — pinned items at the top."
      />

      <PulseStrip>
        <PulseCell label="Unread">
          <div className="flex items-baseline gap-2">
            <Stat value={unread} />
            {unread > 0 ? <span className="inline-block h-1.5 w-1.5 rounded-full bg-warning" /> : null}
          </div>
          <Sub>new since you last visited</Sub>
        </PulseCell>
        <PulseCell label="Total">
          <Stat value={NOTICES.length} />
          <Sub>this term</Sub>
        </PulseCell>
        <PulseCell label="Pinned">
          <Stat value={pinned.length} />
          <Sub>important right now</Sub>
        </PulseCell>
        <PulseCell label="Last update">
          <Stat value={NOTICES[0]?.publishedAt.slice(5) ?? "—"} small />
          <Sub>most recent post</Sub>
        </PulseCell>
      </PulseStrip>

      {pinned.length > 0 ? (
        <section className="mb-10">
          <SectionHeading eyebrow="Pinned" title="Important right now" />
          <ul className="grid gap-px bg-border md:grid-cols-2">
            {pinned.map((n) => (
              <NoticeCard key={n.id} n={n} />
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <SectionHeading eyebrow="Recent" title={`${rest.length} notices`} />
        {rest.length === 0 ? (
          <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
            Nothing else right now.
          </p>
        ) : (
          <ul className="grid gap-px bg-border md:grid-cols-2">
            {rest.map((n) => (
              <NoticeCard key={n.id} n={n} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function NoticeCard({ n }: { n: ParentNotice }) {
  return (
    <li className={cn("flex flex-col gap-3 bg-background p-5", n.read && "opacity-70")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {n.pinned ? <Pin className="h-3.5 w-3.5 text-foreground" aria-hidden /> : null}
            <Eyebrow>
              {n.audience === "all" ? "Everyone" : n.audience === "parents" ? "Parents" : "Class"}
            </Eyebrow>
          </div>
          <p className="mt-2 text-base font-medium leading-snug tracking-tight">{n.title}</p>
          <p className="mt-2 text-xs text-muted-foreground">{n.body}</p>
        </div>
        {!n.read ? <StatusDot tone="warning">New</StatusDot> : null}
      </div>
      <p className="text-[11px] font-mono text-muted-foreground tabular-nums">{n.publishedAt}</p>
    </li>
  );
}
