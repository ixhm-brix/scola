"use client";

import * as React from "react";
import { Plus, Search } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

type DocStatus = "requested" | "in_progress" | "ready" | "collected";
type DocKind = "transcript" | "recommendation" | "certificate" | "id_card" | "letter";

interface DocRequest {
  id: string;
  for: string;
  className: string;
  kind: DocKind;
  status: DocStatus;
  requestedAt: string;
  due: string;
}

const KIND_LABEL: Record<DocKind, string> = {
  transcript: "Transcript",
  recommendation: "Recommendation",
  certificate: "Certificate",
  id_card: "ID card",
  letter: "Letter",
};

const STATUS_TONE: Record<DocStatus, "neutral" | "warning" | "success"> = {
  requested: "neutral",
  in_progress: "warning",
  ready: "success",
  collected: "neutral",
};
const STATUS_LABEL: Record<DocStatus, string> = {
  requested: "Requested",
  in_progress: "In progress",
  ready: "Ready for pickup",
  collected: "Collected",
};

const SEED: DocRequest[] = [
  { id: "1", for: "Eric Niyonsenga", className: "S6A", kind: "transcript", status: "ready", requestedAt: "2026-05-12", due: "2026-05-17" },
  { id: "2", for: "Marie Uwase", className: "S6A", kind: "recommendation", status: "in_progress", requestedAt: "2026-05-13", due: "2026-05-18" },
  { id: "3", for: "Jean Claude Mugisha", className: "P6A", kind: "certificate", status: "requested", requestedAt: "2026-05-15", due: "2026-05-22" },
  { id: "4", for: "Diane Ingabire", className: "P4A", kind: "id_card", status: "ready", requestedAt: "2026-05-10", due: "2026-05-15" },
  { id: "5", for: "Patrick Habineza", className: "S2A", kind: "letter", status: "collected", requestedAt: "2026-05-08", due: "2026-05-13" },
  { id: "6", for: "Aline Mukamana", className: "P3A", kind: "transcript", status: "requested", requestedAt: "2026-05-15", due: "2026-05-22" },
];

const TEMPLATES = [
  { kind: "transcript" as DocKind, name: "Academic transcript", description: "Term-by-term grades for one student." },
  { kind: "recommendation" as DocKind, name: "Recommendation letter", description: "Director-signed character reference." },
  { kind: "certificate" as DocKind, name: "Completion certificate", description: "End-of-cycle certificate (P6, S3, S6)." },
  { kind: "id_card" as DocKind, name: "Student ID card", description: "Photo card with reg number and class." },
  { kind: "letter" as DocKind, name: "Custom letter", description: "Blank letterhead template." },
];

export default function DocumentsPage() {
  const [requests, setRequests] = React.useState<DocRequest[]>(SEED);
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState<string>("active");

  function advance(id: string) {
    setRequests((rs) =>
      rs.map((r) => {
        if (r.id !== id) return r;
        const next: DocStatus =
          r.status === "requested"
            ? "in_progress"
            : r.status === "in_progress"
            ? "ready"
            : "collected";
        return { ...r, status: next };
      }),
    );
    toast.success("Status updated");
  }

  const today = new Date().toISOString().slice(0, 10);

  const filtered = requests.filter((r) => {
    if (status === "active" && r.status === "collected") return false;
    if (status === "ready" && r.status !== "ready") return false;
    if (status === "overdue") {
      if (r.status === "collected") return false;
      if (r.due >= today) return false;
    }
    if (search) {
      const q = search.toLowerCase();
      return r.for.toLowerCase().includes(q) || KIND_LABEL[r.kind].toLowerCase().includes(q);
    }
    return true;
  });

  const ready = requests.filter((r) => r.status === "ready").length;
  const overdue = requests.filter((r) => r.status !== "collected" && r.due < today).length;
  const collected = requests.filter((r) => r.status === "collected").length;

  return (
    <div>
      <PageIntro
        eyebrow="Secretary · Records"
        title="Documents"
        subtitle="Requests for transcripts, letters and certificates — track each one to pickup."
        actions={
          <InkButton>
            <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
            New request
          </InkButton>
        }
      />

      <PulseStrip>
        <PulseCell label="Open requests">
          <Stat value={requests.filter((r) => r.status !== "collected").length} />
          <Sub>still being handled</Sub>
        </PulseCell>
        <PulseCell label="Ready">
          <Stat value={ready} />
          <Sub>waiting for pickup</Sub>
        </PulseCell>
        <PulseCell label="Overdue">
          <div className="flex items-baseline gap-2">
            <Stat value={overdue} />
            {overdue > 0 ? <span className="inline-block h-1.5 w-1.5 rounded-full bg-danger" /> : null}
          </div>
          <Sub>past deadline</Sub>
        </PulseCell>
        <PulseCell label="Collected">
          <Stat value={collected} />
          <Sub>closed</Sub>
        </PulseCell>
      </PulseStrip>

      <section className="mb-12">
        <SectionHeading
          eyebrow="Queue"
          title={`${filtered.length} requests`}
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
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="h-9 w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="ready">Ready</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                  <SelectItem value="all">All</SelectItem>
                </SelectContent>
              </Select>
            </div>
          }
        />

        {filtered.length === 0 ? (
          <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
            Queue is empty.
          </p>
        ) : (
          <ul className="border-y border-border divide-y divide-border/60">
            {filtered.map((r) => {
              const isOverdue = r.status !== "collected" && r.due < today;
              const [first, ...rest] = r.for.split(" ");
              return (
                <li
                  key={r.id}
                  className={cn(
                    "grid grid-cols-[auto_1fr_140px_120px_140px_auto] items-center gap-4 px-1 py-3",
                    r.status === "collected" && "opacity-60",
                  )}
                >
                  <Monogram first={first} last={rest.join(" ")} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium leading-tight">{r.for}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{r.className}</p>
                  </div>
                  <span className="text-xs">{KIND_LABEL[r.kind]}</span>
                  <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                    Due {r.due}
                  </span>
                  <StatusDot tone={isOverdue ? "danger" : STATUS_TONE[r.status]}>
                    {isOverdue ? "Overdue" : STATUS_LABEL[r.status]}
                  </StatusDot>
                  {r.status === "collected" ? (
                    <span className="text-[11px] text-muted-foreground">Done</span>
                  ) : (
                    <GhostButton onClick={() => advance(r.id)} className="h-7 text-xs">
                      Advance
                    </GhostButton>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <SectionHeading eyebrow="Library" title="Templates" />
        <ul className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-3">
          {TEMPLATES.map((t) => (
            <li key={t.kind} className="bg-background p-4">
              <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                {KIND_LABEL[t.kind]}
              </p>
              <p className="mt-2 text-sm font-medium leading-tight">{t.name}</p>
              <p className="mt-1 text-xs text-muted-foreground">{t.description}</p>
              <GhostButton
                onClick={() => toast.success(`Opening ${t.name} template…`)}
                className="mt-3 h-8 text-xs"
              >
                Open
              </GhostButton>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
