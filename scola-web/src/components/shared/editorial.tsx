"use client";

/**
 * Editorial design primitives — the canonical look for Scola.
 *
 * Use these instead of generic Card/Stat patterns. See DESIGN.md / README
 * for the principles behind them. Compose freely.
 */

import * as React from "react";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  Typographic primitives                                                     */
/* -------------------------------------------------------------------------- */

export function Eyebrow({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground",
        className,
      )}
    >
      {children}
    </p>
  );
}

export function DisplayHeading({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <h1
      className={cn("text-[34px] font-medium leading-none tracking-tight", className)}
      style={{ fontFeatureSettings: '"ss01", "cv11"' }}
    >
      {children}
    </h1>
  );
}

export function PageIntro({
  eyebrow,
  title,
  subtitle,
  actions,
  className,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("mb-10", className)}>
      {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <DisplayHeading>{title}</DisplayHeading>
          {subtitle ? (
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">{subtitle}</p>
          ) : null}
        </div>
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  aside,
  className,
}: {
  eyebrow: React.ReactNode;
  title: React.ReactNode;
  aside?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex items-end justify-between gap-4", className)}>
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="mt-1 text-lg font-medium tracking-tight">{title}</h2>
      </div>
      {aside ? <div className="text-xs text-muted-foreground">{aside}</div> : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Buttons                                                                    */
/* -------------------------------------------------------------------------- */

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement>;

export function InkButton({ children, className, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex h-9 items-center gap-1.5 bg-foreground px-3.5 text-sm font-medium text-background hover:bg-foreground/90 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function GhostButton({ children, className, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex h-9 items-center gap-1.5 border border-border bg-transparent px-3 text-sm font-medium text-foreground hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/*  Pulse strip — the canonical "metrics" pattern                              */
/* -------------------------------------------------------------------------- */

export function PulseStrip({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const count = React.Children.count(children);
  return (
    <section className={cn("mb-12 border-y border-border", className)}>
      <div
        className={cn(
          "grid grid-cols-2 divide-x divide-border",
          count === 3 && "md:grid-cols-3",
          count === 4 && "md:grid-cols-4",
          count === 5 && "md:grid-cols-5",
          count === 6 && "md:grid-cols-6",
        )}
      >
        {children}
      </div>
    </section>
  );
}

export function PulseCell({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 px-5 py-5">
      <Eyebrow>{label}</Eyebrow>
      <div>{children}</div>
    </div>
  );
}

export function Stat({ value, small }: { value: string | number; small?: boolean }) {
  return (
    <span
      className={cn(
        "font-medium tabular-nums tracking-tight",
        small ? "text-xl" : "text-3xl leading-none",
      )}
    >
      {value}
    </span>
  );
}

export function Sub({ children }: { children: React.ReactNode }) {
  return <p className="mt-1.5 text-xs text-muted-foreground">{children}</p>;
}

/* -------------------------------------------------------------------------- */
/*  Inline visualisations                                                      */
/* -------------------------------------------------------------------------- */

export function Sparkline({
  values,
  className,
}: {
  values: number[];
  className?: string;
}) {
  const w = 84;
  const h = 22;
  if (values.length < 2) return null;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const path = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * w;
      const y = h - ((v - min) / range) * (h - 4) - 2;
      return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className={cn("h-5 w-[84px]", className)}
      preserveAspectRatio="none"
    >
      <path d={path} fill="none" stroke="currentColor" strokeWidth={1.25} strokeLinejoin="round" />
    </svg>
  );
}

type DonutTone = "default" | "auto" | "success" | "warning" | "danger";

export function Donut({
  value,
  size = 28,
  tone = "default",
}: {
  value: number;
  size?: number;
  tone?: DonutTone;
}) {
  const stroke = 3.5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value / 100));

  const resolved: Exclude<DonutTone, "auto"> =
    tone === "auto" ? (value >= 70 ? "success" : value >= 50 ? "warning" : "danger") : tone;
  const toneClass = {
    default: "text-foreground",
    success: "text-success",
    warning: "text-warning",
    danger: "text-danger",
  }[resolved];

  return (
    <svg width={size} height={size} className={cn("-rotate-90", toneClass)}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke="currentColor"
        strokeOpacity={0.12}
        strokeWidth={stroke}
        fill="none"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke="currentColor"
        strokeWidth={stroke}
        fill="none"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct)}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SplitBar({ a, b }: { a: number; b: number }) {
  const total = a + b || 1;
  const pct = (a / total) * 100;
  return (
    <div className="flex h-[6px] w-full overflow-hidden bg-foreground/10">
      <div className="h-full bg-foreground/80" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function FillBar({
  value,
  max,
  warnAt = 90,
}: {
  value: number;
  max: number;
  warnAt?: number;
}) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  const heavy = pct > warnAt;
  return (
    <div className="h-[3px] w-full bg-foreground/10">
      <div
        className={cn("h-full", heavy ? "bg-warning" : "bg-foreground/70")}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Status indicators                                                          */
/* -------------------------------------------------------------------------- */

type Tone = "success" | "warning" | "danger" | "neutral";

export function StatusDot({
  tone = "neutral",
  children,
}: {
  tone?: Tone;
  children: React.ReactNode;
}) {
  const dotClass: Record<Tone, string> = {
    success: "bg-success",
    warning: "bg-warning",
    danger: "bg-danger",
    neutral: "bg-muted-foreground/50",
  };
  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <span className={cn("h-1.5 w-1.5 rounded-full", dotClass[tone])} />
      <span className={tone === "neutral" ? "text-muted-foreground" : "text-foreground"}>
        {children}
      </span>
    </span>
  );
}

export function Monogram({
  first,
  last,
  className,
}: {
  first?: string | null;
  last?: string | null;
  className?: string;
}) {
  const init = `${first?.[0] ?? ""}${last?.[0] ?? ""}`.toUpperCase() || "·";
  return (
    <span
      className={cn(
        "inline-flex h-8 w-8 items-center justify-center border border-border bg-background text-[11px] font-medium tracking-wider",
        className,
      )}
    >
      {init}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Editorial pagination                                                       */
/* -------------------------------------------------------------------------- */

export function Pager({
  page,
  pages,
  onPage,
  className,
}: {
  page: number;
  pages: number;
  onPage: (p: number) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-1 text-xs", className)}>
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
        className="h-7 border border-border px-2.5 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
      >
        Previous
      </button>
      <span className="px-2 tabular-nums text-muted-foreground">
        {page} / {pages}
      </span>
      <button
        type="button"
        disabled={page >= pages}
        onClick={() => onPage(page + 1)}
        className="h-7 border border-border px-2.5 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
      >
        Next
      </button>
    </div>
  );
}
