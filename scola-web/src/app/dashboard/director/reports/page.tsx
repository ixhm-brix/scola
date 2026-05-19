"use client";

import { ArrowUpRight } from "lucide-react";
import { toast } from "sonner";

import {
  Eyebrow,
  GhostButton,
  PageIntro,
  SectionHeading,
  StatusDot,
} from "@/components/shared/editorial";

interface Report {
  id: string;
  title: string;
  description: string;
  cadence: string;
  lastGenerated: string | null;
}

interface Group {
  eyebrow: string;
  title: string;
  /** Tailwind background class for the small dot prefix on the section heading */
  accent: string;
  reports: Report[];
}

const GROUPS: Group[] = [
  {
    eyebrow: "Academic",
    title: "Academic reports",
    accent: "bg-success",
    reports: [
      {
        id: "term-performance",
        title: "Term performance summary",
        description: "Class-by-class averages, top performers and subjects below threshold.",
        cadence: "Per term",
        lastGenerated: "2026-04-08",
      },
      {
        id: "subject-coverage",
        title: "Subject coverage gaps",
        description: "Subjects without an assigned teacher this term.",
        cadence: "Weekly",
        lastGenerated: "2026-05-12",
      },
      {
        id: "report-cards",
        title: "Term report cards",
        description: "Individual student report cards ready for printing or email.",
        cadence: "End of term",
        lastGenerated: null,
      },
    ],
  },
  {
    eyebrow: "Finance",
    title: "Finance reports",
    accent: "bg-warning",
    reports: [
      {
        id: "collection-ledger",
        title: "Collection ledger",
        description: "All invoices, payments and balances grouped by class and student.",
        cadence: "Daily",
        lastGenerated: "2026-05-15",
      },
      {
        id: "defaulters",
        title: "Defaulters list",
        description: "Outstanding balances aged 30, 60 and 90 days.",
        cadence: "Weekly",
        lastGenerated: "2026-05-12",
      },
      {
        id: "method-mix",
        title: "Payment method mix",
        description: "Cash vs Mobile Money vs Bank Transfer across the term.",
        cadence: "Monthly",
        lastGenerated: "2026-04-30",
      },
    ],
  },
  {
    eyebrow: "Operations",
    title: "Attendance & people",
    accent: "bg-primary",
    reports: [
      {
        id: "attendance-summary",
        title: "Attendance summary",
        description: "Daily attendance rate per class, with chronic absentees flagged.",
        cadence: "Weekly",
        lastGenerated: "2026-05-13",
      },
      {
        id: "staff-roster",
        title: "Staff roster",
        description: "Active staff, role mix and teacher-to-class ratios.",
        cadence: "Monthly",
        lastGenerated: "2026-05-01",
      },
      {
        id: "enrollment-trend",
        title: "Enrollment trend",
        description: "New, withdrawn, transferred students by class and term.",
        cadence: "Per term",
        lastGenerated: null,
      },
    ],
  },
];

function fmtRelative(iso: string | null): string {
  if (!iso) return "Never generated";
  const d = new Date(iso);
  const days = Math.floor((Date.now() - d.getTime()) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  return d.toLocaleDateString("en-GB", { month: "short", day: "2-digit", year: "numeric" });
}

export default function ReportsPage() {
  const total = GROUPS.reduce((s, g) => s + g.reports.length, 0);
  return (
    <div>
      <PageIntro
        eyebrow="Director · Documents"
        title="Reports"
        subtitle="Pre-built reports across academics, finance and operations. Generate, download, share."
      />

      <div className="mb-10 border-y border-border px-1 py-4">
        <div className="flex flex-wrap items-center gap-6 text-sm">
          <Eyebrow>{total} reports</Eyebrow>
          <span className="text-muted-foreground">
            Reports run against your current term. Past terms are available in the archive.
          </span>
        </div>
      </div>

      <div className="space-y-12">
        {GROUPS.map((g) => (
          <section key={g.eyebrow}>
            <SectionHeading
              eyebrow={
                <span className="inline-flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 rounded-full ${g.accent}`} aria-hidden />
                  {g.eyebrow}
                </span>
              }
              title={g.title}
            />
            <ul className="border-y border-border divide-y divide-border/60">
              {g.reports.map((r) => (
                <li
                  key={r.id}
                  className="grid grid-cols-[1fr_auto] items-center gap-4 px-1 py-4 sm:grid-cols-[1fr_120px_140px_auto]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium leading-tight">{r.title}</p>
                      {r.lastGenerated ? null : <StatusDot tone="warning">Never run</StatusDot>}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{r.description}</p>
                  </div>
                  <p className="hidden text-xs text-muted-foreground sm:block">{r.cadence}</p>
                  <p className="hidden text-xs text-muted-foreground tabular-nums sm:block">
                    {fmtRelative(r.lastGenerated)}
                  </p>
                  <div className="flex items-center gap-2 justify-self-end">
                    <GhostButton
                      onClick={() => toast.success(`Generating "${r.title}"…`)}
                      className="h-8 text-xs"
                    >
                      Generate
                      <ArrowUpRight className="h-3 w-3" />
                    </GhostButton>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
