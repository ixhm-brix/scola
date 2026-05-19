"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";

import {
  GhostButton,
  InkButton,
  Monogram,
  PageIntro,
  PulseCell,
  PulseStrip,
  Pager,
  SectionHeading,
  SplitBar,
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
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Page, Role, Staff } from "@/types";

/* -------------------------------------------------------------------------- */
/*  Data                                                                       */
/* -------------------------------------------------------------------------- */

function useAllStaff() {
  return useQuery({
    queryKey: ["director", "staff", "all"],
    queryFn: async () => {
      const res = await api.get<Page<Staff>>("/staff", { params: { page: 1, limit: 500 } });
      return res.data.data;
    },
  });
}

/* -------------------------------------------------------------------------- */
/*  Role metadata                                                              */
/* -------------------------------------------------------------------------- */

const ROLE_LABEL: Record<Role, string> = {
  DIRECTOR: "Director",
  DOS: "Director of Studies",
  BURSAR: "Bursar",
  TEACHER: "Teacher",
  ADMIN: "Administrator",
};

const ROLE_ORDER: Role[] = ["DIRECTOR", "DOS", "BURSAR", "TEACHER", "ADMIN"];
const LEADERSHIP: Role[] = ["DIRECTOR", "DOS", "BURSAR", "ADMIN"];

/* -------------------------------------------------------------------------- */
/*  Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function StaffPage() {
  const { data, isLoading } = useAllStaff();
  const [search, setSearch] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState<string>("all");
  const [status, setStatus] = React.useState<string>("active");
  const [page, setPage] = React.useState(1);
  const pageSize = 12;

  React.useEffect(() => {
    setPage(1);
  }, [search, roleFilter, status]);

  if (isLoading || !data) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const active = data.filter((s) => s.is_active);
  const teachers = active.filter((s) => s.role === "TEACHER");
  const leadership = active.filter((s) => LEADERSHIP.includes(s.role));
  const inactive = data.filter((s) => !s.is_active);

  // Distribution by role for the pulse strip
  const byRole: Record<Role, number> = {
    DIRECTOR: 0,
    DOS: 0,
    BURSAR: 0,
    TEACHER: 0,
    ADMIN: 0,
  };
  for (const s of active) byRole[s.role]++;

  const filtered = data.filter((s) => {
    if (status === "active" && !s.is_active) return false;
    if (status === "inactive" && s.is_active) return false;
    if (roleFilter !== "all" && s.role !== roleFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      if (
        !s.first_name.toLowerCase().includes(q) &&
        !s.last_name.toLowerCase().includes(q) &&
        !s.email.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const slice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div>
      <PageIntro
        eyebrow="Director · People"
        title="Staff"
        subtitle="Everyone who teaches, leads, or supports day-to-day operations."
        actions={
          <>
            <GhostButton>Export</GhostButton>
            <InkButton>
              <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
              Add staff
            </InkButton>
          </>
        }
      />

      <PulseStrip>
        <PulseCell label="Total staff">
          <Stat value={active.length} />
          <Sub>currently on roster</Sub>
        </PulseCell>
        <PulseCell label="Teachers">
          <Stat value={teachers.length} />
          <Sub>
            {Math.round((teachers.length / Math.max(1, active.length)) * 100)}% of all staff
          </Sub>
        </PulseCell>
        <PulseCell label="Leadership">
          <Stat value={leadership.length} />
          <div className="mt-3 w-full">
            <SplitBar a={teachers.length} b={leadership.length} />
          </div>
          <Sub>director · DOS · bursar · admin</Sub>
        </PulseCell>
        <PulseCell label="Off-roster">
          <div className="flex items-baseline gap-2">
            <Stat value={inactive.length} />
            {inactive.length > 0 ? (
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-muted-foreground/60" />
            ) : null}
          </div>
          <Sub>not currently active</Sub>
        </PulseCell>
      </PulseStrip>

      {/* Role breakdown — small ribbon of role counts */}
      <section className="mb-10">
        <SectionHeading eyebrow="Composition" title="By role" />
        <ul className="grid grid-cols-2 gap-px bg-border sm:grid-cols-5">
          {ROLE_ORDER.map((r) => {
            const count = byRole[r];
            const pct = active.length > 0 ? Math.round((count / active.length) * 100) : 0;
            return (
              <li key={r} className="flex flex-col gap-1.5 bg-background p-4">
                <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                  {ROLE_LABEL[r]}
                </p>
                <div className="flex items-baseline gap-2 tabular-nums">
                  <span className="text-xl font-medium">{count}</span>
                  <span className="text-xs text-muted-foreground">· {pct}%</span>
                </div>
                <div className="h-[3px] w-full bg-foreground/10">
                  <div className="h-full bg-foreground/70" style={{ width: `${pct}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Directory */}
      <section>
        <SectionHeading
          eyebrow="Directory"
          title={
            <>
              {filtered.length}{" "}
              <span className="text-muted-foreground">
                {filtered.length === 1 ? "person" : "people"}
              </span>
            </>
          }
        />

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email"
              className="h-9 pl-9"
            />
          </div>

          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="h-9 w-[180px]">
              <SelectValue placeholder="Role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All roles</SelectItem>
              {ROLE_ORDER.map((r) => (
                <SelectItem key={r} value={r}>
                  {ROLE_LABEL[r]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="h-9 w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
              <SelectItem value="all">All</SelectItem>
            </SelectContent>
          </Select>

          {roleFilter !== "all" || search || status !== "active" ? (
            <button
              type="button"
              onClick={() => {
                setRoleFilter("all");
                setSearch("");
                setStatus("active");
              }}
              className="ml-auto text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Reset filters
            </button>
          ) : null}
        </div>

        {slice.length === 0 ? (
          <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
            No staff match these filters.
          </p>
        ) : (
          <ul className="border-y border-border divide-y divide-border/60">
            {slice.map((s) => (
              <li
                key={s.id}
                className={cn(
                  "grid grid-cols-[auto_1fr_auto_auto] items-center gap-4 px-1 py-3",
                )}
              >
                <Monogram first={s.first_name} last={s.last_name} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium leading-tight">
                    {s.first_name} {s.last_name}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    {s.email}
                    {s.phone ? <> · {s.phone}</> : null}
                  </p>
                </div>
                <span className="hidden text-xs text-muted-foreground sm:inline">
                  {ROLE_LABEL[s.role]}
                </span>
                <StatusDot tone={s.is_active ? "success" : "neutral"}>
                  {s.is_active ? "Active" : "Off-roster"}
                </StatusDot>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Showing {slice.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
            {(safePage - 1) * pageSize + slice.length} of {filtered.length}
          </span>
          <Pager page={safePage} pages={totalPages} onPage={setPage} />
        </div>
      </section>
    </div>
  );
}
