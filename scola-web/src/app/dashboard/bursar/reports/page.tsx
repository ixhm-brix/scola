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
  format: string;
  lastGenerated: string | null;
}
interface Group {
  eyebrow: string;
  title: string;
  reports: Report[];
}

const GROUPS: Group[] = [
  {
    eyebrow: "Daily",
    title: "Daily reconciliation",
    reports: [
      {
        id: "daily-collection",
        title: "End-of-day collection",
        description: "Payments received today, totalled by method and operator.",
        cadence: "Daily",
        format: "PDF · CSV",
        lastGenerated: "2026-05-16",
      },
      {
        id: "bank-deposit",
        title: "Bank deposit slip",
        description: "Cash and cheque amounts ready to deposit, with reference numbers.",
        cadence: "Daily",
        format: "PDF",
        lastGenerated: "2026-05-15",
      },
    ],
  },
  {
    eyebrow: "Periodic",
    title: "Termly statements",
    reports: [
      {
        id: "term-statement",
        title: "Term financial statement",
        description: "All invoices, payments and adjustments grouped by class.",
        cadence: "Per term",
        format: "PDF · Excel",
        lastGenerated: "2026-04-08",
      },
      {
        id: "aging",
        title: "Aging report",
        description: "Outstanding balances by 30 / 60 / 90+ day buckets.",
        cadence: "Weekly",
        format: "PDF · Excel",
        lastGenerated: "2026-05-12",
      },
      {
        id: "student-statement",
        title: "Student statements",
        description: "One statement per student, ready for parents.",
        cadence: "Per term",
        format: "PDF",
        lastGenerated: null,
      },
    ],
  },
  {
    eyebrow: "Compliance",
    title: "Audit & compliance",
    reports: [
      {
        id: "trial-balance",
        title: "Trial balance",
        description: "Debits and credits reconciled across the term.",
        cadence: "Monthly",
        format: "Excel",
        lastGenerated: "2026-04-30",
      },
      {
        id: "void-log",
        title: "Voided transactions",
        description: "Receipts cancelled or refunded with reason and approver.",
        cadence: "Monthly",
        format: "PDF",
        lastGenerated: "2026-04-30",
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

export default function BursarReportsPage() {
  const total = GROUPS.reduce((s, g) => s + g.reports.length, 0);
  return (
    <div>
      <PageIntro
        eyebrow="Bursar · Documents"
        title="Financial reports"
        subtitle="Pre-built financial reports ready to generate, print or hand to your auditor."
      />

      <div className="mb-10 border-y border-border px-1 py-4">
        <div className="flex flex-wrap items-center gap-6 text-sm">
          <Eyebrow>{total} reports</Eyebrow>
          <span className="text-muted-foreground">
            Reports cover the current academic term. Archived terms available on request.
          </span>
        </div>
      </div>

      <div className="space-y-12">
        {GROUPS.map((g) => (
          <section key={g.eyebrow}>
            <SectionHeading eyebrow={g.eyebrow} title={g.title} />
            <ul className="border-y border-border divide-y divide-border/60">
              {g.reports.map((r) => (
                <li
                  key={r.id}
                  className="grid grid-cols-[1fr_auto] items-center gap-4 px-1 py-4 sm:grid-cols-[1fr_100px_120px_140px_auto]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium leading-tight">{r.title}</p>
                      {r.lastGenerated ? null : <StatusDot tone="warning">Never run</StatusDot>}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{r.description}</p>
                  </div>
                  <p className="hidden text-xs text-muted-foreground sm:block">{r.cadence}</p>
                  <p className="hidden font-mono text-[11px] text-muted-foreground sm:block">{r.format}</p>
                  <p className="hidden text-xs text-muted-foreground tabular-nums sm:block">
                    {fmtRelative(r.lastGenerated)}
                  </p>
                  <GhostButton
                    onClick={() => toast.success(`Generating "${r.title}"…`)}
                    className="h-8 text-xs"
                  >
                    Generate
                    <ArrowUpRight className="h-3 w-3" />
                  </GhostButton>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
