"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import {
  Monogram,
  PageIntro,
  SectionHeading,
  StatusDot,
} from "@/components/shared/editorial";
import { useCurrentUser } from "@/hooks/useAuth";

export default function ParentChildrenPage() {
  const { data: me } = useCurrentUser();
  const children = me?.children ?? [];

  return (
    <div>
      <PageIntro
        eyebrow="Family"
        title="My children"
        subtitle="Tap a child to see their grades, attendance and balance in detail."
      />

      <SectionHeading
        eyebrow="Roster"
        title={`${children.length} ${children.length === 1 ? "child" : "children"}`}
      />

      {children.length === 0 ? (
        <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
          No children linked to this account. Contact the school office.
        </p>
      ) : (
        <ul className="border-y border-border divide-y divide-border/60">
          {children.map((c) => (
            <li key={c.id}>
              <Link
                href={`/dashboard/parent/children/${c.id}`}
                className="group grid grid-cols-[auto_1fr_auto_auto] items-center gap-4 px-1 py-4 transition-colors hover:bg-accent/40"
              >
                <Monogram first={c.first_name} last={c.last_name} className="h-10 w-10" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium leading-tight">
                    {c.first_name} {c.last_name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                    {c.class_name ?? "—"} · {c.reg_number}
                  </p>
                </div>
                <StatusDot tone="neutral">{c.relationship.toLowerCase()}</StatusDot>
                <ArrowUpRight
                  className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
                  aria-hidden
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
