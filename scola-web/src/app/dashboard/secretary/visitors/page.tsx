"use client";

import * as React from "react";
import { Plus, Search } from "lucide-react";
import { toast } from "sonner";

import {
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface Visitor {
  id: string;
  name: string;
  phone: string;
  purpose: string;
  arrived: string;
  out: string | null;
  type: "parent" | "supplier" | "guest" | "staff";
}

const SEED: Visitor[] = [
  { id: "1", name: "Theogene Kalisa", phone: "0788 100 200", purpose: "Parent meeting — P3A", arrived: "08:45", out: null, type: "parent" },
  { id: "2", name: "Sandrine Mukamana", phone: "0788 211 311", purpose: "Bus driver shift", arrived: "07:30", out: "11:00", type: "staff" },
  { id: "3", name: "Damien Habineza", phone: "0788 322 422", purpose: "Supplier delivery", arrived: "09:15", out: "09:40", type: "supplier" },
  { id: "4", name: "Esther Niyonsenga", phone: "0788 433 533", purpose: "Admissions inquiry", arrived: "10:20", out: null, type: "guest" },
  { id: "5", name: "Beatrice Uwase", phone: "0788 544 644", purpose: "Parent meeting — S2A", arrived: "11:10", out: "11:35", type: "parent" },
  { id: "6", name: "Innocent Bizimana", phone: "0788 655 755", purpose: "Maintenance — plumbing", arrived: "13:00", out: null, type: "supplier" },
];

const TYPE_TONE: Record<Visitor["type"], "success" | "warning" | "neutral" | "danger"> = {
  parent: "success",
  supplier: "warning",
  guest: "neutral",
  staff: "neutral",
};

export default function VisitorsPage() {
  const [visitors, setVisitors] = React.useState<Visitor[]>(SEED);
  const [search, setSearch] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState<string>("all");

  function signOut(id: string) {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    setVisitors((v) => v.map((x) => (x.id === id ? { ...x, out: `${hh}:${mm}` } : x)));
    toast.success("Signed out");
  }

  const filtered = visitors.filter((v) => {
    if (typeFilter !== "all" && v.type !== typeFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return v.name.toLowerCase().includes(q) || v.purpose.toLowerCase().includes(q) || v.phone.includes(q);
    }
    return true;
  });

  const onSite = visitors.filter((v) => !v.out).length;
  const parents = visitors.filter((v) => v.type === "parent").length;
  const suppliers = visitors.filter((v) => v.type === "supplier").length;

  return (
    <div>
      <PageIntro
        eyebrow="Secretary · Front desk"
        title="Visitors"
        subtitle="Who's on campus, who came in today, who's still here."
        actions={
          <InkButton>
            <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
            Sign in visitor
          </InkButton>
        }
      />

      <PulseStrip>
        <PulseCell label="Today">
          <Stat value={visitors.length} />
          <Sub>visitors logged</Sub>
        </PulseCell>
        <PulseCell label="On site">
          <div className="flex items-baseline gap-2">
            <Stat value={onSite} />
            {onSite > 0 ? <span className="inline-block h-1.5 w-1.5 rounded-full bg-success" /> : null}
          </div>
          <Sub>not yet signed out</Sub>
        </PulseCell>
        <PulseCell label="Parents">
          <Stat value={parents} />
          <Sub>of {visitors.length} today</Sub>
        </PulseCell>
        <PulseCell label="Suppliers">
          <Stat value={suppliers} />
          <Sub>deliveries · maintenance</Sub>
        </PulseCell>
      </PulseStrip>

      <section>
        <SectionHeading
          eyebrow="Log"
          title={`${filtered.length} visitors`}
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
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="h-9 w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All visitors</SelectItem>
                  <SelectItem value="parent">Parents</SelectItem>
                  <SelectItem value="supplier">Suppliers</SelectItem>
                  <SelectItem value="guest">Guests</SelectItem>
                  <SelectItem value="staff">Staff</SelectItem>
                </SelectContent>
              </Select>
            </div>
          }
        />

        {filtered.length === 0 ? (
          <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">
            Nobody matches.
          </p>
        ) : (
          <ul className="border-y border-border divide-y divide-border/60">
            <li className="grid grid-cols-[1fr_120px_100px_120px_auto] gap-4 px-1 py-2 text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
              <span>Visitor & purpose</span>
              <span>Phone</span>
              <span>Type</span>
              <span>Time</span>
              <span>Action</span>
            </li>
            {filtered.map((v) => (
              <li
                key={v.id}
                className={cn(
                  "grid grid-cols-[1fr_120px_100px_120px_auto] items-center gap-4 px-1 py-3",
                  v.out && "opacity-60",
                )}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium leading-tight">{v.name}</p>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{v.purpose}</p>
                </div>
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground">{v.phone}</span>
                <StatusDot tone={TYPE_TONE[v.type]}>{v.type}</StatusDot>
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                  {v.arrived}
                  {v.out ? <> – {v.out}</> : null}
                </span>
                {v.out ? (
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground">Out</span>
                ) : (
                  <GhostButton onClick={() => signOut(v.id)} className="h-7 text-xs">
                    Sign out
                  </GhostButton>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
