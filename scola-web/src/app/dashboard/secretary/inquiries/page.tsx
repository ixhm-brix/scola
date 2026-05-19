"use client";

import * as React from "react";
import { Plus, Search } from "lucide-react";
import { toast } from "sonner";

import {
  Eyebrow,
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

type Source = "phone" | "walk_in" | "email" | "referral";
type State = "open" | "in_progress" | "converted" | "declined";

interface Inquiry {
  id: string;
  parent: string;
  phone: string;
  source: Source;
  childAge: number;
  targetClass: string;
  receivedAt: string;
  state: State;
  note: string;
}

const SEED: Inquiry[] = [
  { id: "1", parent: "Solange Mukamana", phone: "0788 100 200", source: "walk_in", childAge: 6, targetClass: "P1A", receivedAt: "2026-05-16 08:30", state: "in_progress", note: "Asked about uniforms and fees. Wants to enrol for Term 2." },
  { id: "2", parent: "Jean Bosco Ntaganda", phone: "0788 211 311", source: "phone", childAge: 11, targetClass: "P5A", receivedAt: "2026-05-15 14:00", state: "open", note: "Transferring from a school in Musanze." },
  { id: "3", parent: "Esther Nyirahabineza", phone: "0788 322 422", source: "referral", childAge: 14, targetClass: "S1A", receivedAt: "2026-05-15 11:00", state: "open", note: "Referred by Mr. Habimana (parent of S2 student)." },
  { id: "4", parent: "Patrick Iradukunda", phone: "0788 433 533", source: "email", childAge: 8, targetClass: "P3A", receivedAt: "2026-05-14 09:45", state: "converted", note: "Confirmed. Enrolment paperwork done." },
  { id: "5", parent: "Marie Uwineza", phone: "0788 544 644", source: "walk_in", childAge: 16, targetClass: "S4A", receivedAt: "2026-05-13 13:00", state: "declined", note: "S4 capacity full. Suggested they try next term." },
  { id: "6", parent: "Damien Habineza", phone: "0788 655 755", source: "phone", childAge: 5, targetClass: "P1A", receivedAt: "2026-05-13 10:15", state: "in_progress", note: "Pending birth certificate." },
];

const SOURCE_LABEL: Record<Source, string> = {
  phone: "Phone",
  walk_in: "Walk-in",
  email: "Email",
  referral: "Referral",
};

const STATE_TONE: Record<State, "warning" | "neutral" | "success" | "danger"> = {
  open: "warning",
  in_progress: "neutral",
  converted: "success",
  declined: "danger",
};
const STATE_LABEL: Record<State, string> = {
  open: "Open",
  in_progress: "In progress",
  converted: "Converted",
  declined: "Declined",
};

export default function InquiriesPage() {
  const [items] = React.useState<Inquiry[]>(SEED);
  const [search, setSearch] = React.useState("");
  const [filter, setFilter] = React.useState<string>("active");

  const today = new Date().toISOString().slice(0, 10);
  const todayCount = items.filter((i) => i.receivedAt.startsWith(today)).length;
  const open = items.filter((i) => i.state === "open").length;
  const converted = items.filter((i) => i.state === "converted").length;
  const convRate = items.length > 0 ? Math.round((converted / items.length) * 100) : 0;

  // Source breakdown
  const bySource: Record<Source, number> = { phone: 0, walk_in: 0, email: 0, referral: 0 };
  for (const i of items) bySource[i.source]++;

  const filtered = items.filter((i) => {
    if (filter === "active" && (i.state === "converted" || i.state === "declined")) return false;
    if (filter === "converted" && i.state !== "converted") return false;
    if (filter === "declined" && i.state !== "declined") return false;
    if (search) {
      const q = search.toLowerCase();
      return i.parent.toLowerCase().includes(q) || i.phone.includes(q) || i.note.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div>
      <PageIntro
        eyebrow="Secretary · Admissions"
        title="Inquiries"
        subtitle="Prospective parents reaching out — keep every conversation moving toward a decision."
        actions={
          <InkButton>
            <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
            Log inquiry
          </InkButton>
        }
      />

      <PulseStrip>
        <PulseCell label="Today">
          <Stat value={todayCount} />
          <Sub>new inquiries</Sub>
        </PulseCell>
        <PulseCell label="Open">
          <div className="flex items-baseline gap-2">
            <Stat value={open} />
            {open > 0 ? <span className="inline-block h-1.5 w-1.5 rounded-full bg-warning" /> : null}
          </div>
          <Sub>need a first response</Sub>
        </PulseCell>
        <PulseCell label="Converted">
          <Stat value={converted} />
          <Sub>enrolled this period</Sub>
        </PulseCell>
        <PulseCell label="Conversion rate">
          <Stat value={`${convRate}%`} small />
          <Sub>of {items.length} total</Sub>
        </PulseCell>
      </PulseStrip>

      <section className="mb-12">
        <SectionHeading eyebrow="Source" title="Where they came from" />
        <ul className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
          {(Object.keys(bySource) as Source[]).map((s) => (
            <li key={s} className="flex flex-col gap-1 bg-background p-4">
              <Eyebrow>{SOURCE_LABEL[s]}</Eyebrow>
              <p className="text-2xl font-medium tabular-nums">{bySource[s]}</p>
              <div className="h-[3px] w-full bg-foreground/10">
                <div
                  className="h-full bg-foreground/70"
                  style={{
                    width: `${items.length > 0 ? (bySource[s] / items.length) * 100 : 0}%`,
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <SectionHeading
          eyebrow="Pipeline"
          title={`${filtered.length} inquiries`}
          aside={
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search"
                  className="h-9 w-[200px] pl-9"
                />
              </div>
              <Select value={filter} onValueChange={setFilter}>
                <SelectTrigger className="h-9 w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="converted">Converted</SelectItem>
                  <SelectItem value="declined">Declined</SelectItem>
                  <SelectItem value="all">All</SelectItem>
                </SelectContent>
              </Select>
            </div>
          }
        />

        {filtered.length === 0 ? (
          <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
            No inquiries match.
          </p>
        ) : (
          <ul className="border-y border-border divide-y divide-border/60">
            {filtered.map((i) => {
              const [first, ...rest] = i.parent.split(" ");
              return (
                <li
                  key={i.id}
                  className={cn(
                    "grid grid-cols-[auto_1fr_120px_100px_140px_auto] items-start gap-4 px-1 py-4",
                    (i.state === "converted" || i.state === "declined") && "opacity-70",
                  )}
                >
                  <Monogram first={first} last={rest.join(" ")} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium leading-tight">{i.parent}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                      {i.phone} · child age {i.childAge} → {i.targetClass}
                    </p>
                    <p className="mt-1 line-clamp-1 text-xs text-foreground/80">{i.note}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{SOURCE_LABEL[i.source]}</span>
                  <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {i.receivedAt.slice(5, 10)}
                  </span>
                  <StatusDot tone={STATE_TONE[i.state]}>{STATE_LABEL[i.state]}</StatusDot>
                  <GhostButton
                    onClick={() => toast.success(`Call ${i.parent}`)}
                    className="h-7 text-xs"
                  >
                    Call
                  </GhostButton>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
