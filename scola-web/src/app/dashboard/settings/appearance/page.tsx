"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";

import { SectionHeading } from "@/components/shared/editorial";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { usePreferences, useUpdatePreferences } from "@/hooks/useTheme";
import type { Theme } from "@/types";

const THEMES: {
  value: Theme;
  label: string;
  description: string;
  preview: { bg: string; surface: string; line: string; accent: string };
}[] = [
  {
    value: "LIGHT",
    label: "Light",
    description: "Clean paper. Best for daytime.",
    preview: {
      bg: "bg-white",
      surface: "bg-slate-100",
      line: "bg-slate-200",
      accent: "bg-slate-900",
    },
  },
  {
    value: "DARK",
    label: "Midnight",
    description: "Deep slate-blue. Softer than pure black.",
    preview: {
      bg: "bg-slate-950",
      surface: "bg-slate-900",
      line: "bg-slate-800",
      accent: "bg-blue-400",
    },
  },
  {
    value: "ONYX",
    label: "Onyx",
    description: "True black. Maximum contrast, minimum glow.",
    preview: {
      bg: "bg-black",
      surface: "bg-neutral-900",
      line: "bg-neutral-800",
      accent: "bg-white",
    },
  },
  {
    value: "SYSTEM",
    label: "System",
    description: "Follows your operating system.",
    preview: {
      bg: "bg-gradient-to-br from-white via-white to-black",
      surface: "bg-neutral-400/40",
      line: "bg-neutral-400/50",
      accent: "bg-neutral-700",
    },
  },
];

function ThemePreview({ tone }: { tone: (typeof THEMES)[number]["preview"] }) {
  return (
    <div className={cn("h-24 w-full overflow-hidden border border-border", tone.bg)}>
      <div className={cn("h-4 border-b border-border/50", tone.surface)} />
      <div className="space-y-1.5 p-3">
        <div className={cn("h-1.5 w-3/4", tone.line)} />
        <div className={cn("h-1.5 w-1/2", tone.line)} />
        <div className={cn("mt-2 h-2 w-14", tone.accent)} />
      </div>
    </div>
  );
}

export default function AppearancePage() {
  const prefs = usePreferences();
  const update = useUpdatePreferences();
  const currentTheme = prefs.data?.theme ?? "LIGHT";
  const currentLang = prefs.data?.language ?? "en";

  function chooseTheme(value: Theme) {
    if (value === currentTheme) return;
    update.mutate(
      { theme: value },
      {
        onSuccess: () => toast.success("Theme applied"),
        onError: () => toast.error("Failed to update theme"),
      },
    );
  }

  function chooseLang(value: string) {
    if (value === "en") {
      update.mutate({ language: "en" }, { onSuccess: () => toast.success("Language updated") });
    } else {
      toast.info("Coming soon — only English is functional for now.");
    }
  }

  return (
    <div className="space-y-10">
      <section>
        <SectionHeading eyebrow="Theme" title="How Scola looks" aside={<span>persists across devices</span>} />
        <div className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
          {THEMES.map((opt) => {
            const active = currentTheme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => chooseTheme(opt.value)}
                className={cn(
                  "group relative flex flex-col gap-3 bg-background p-4 text-left transition-colors hover:bg-accent/40",
                )}
              >
                <ThemePreview tone={opt.preview} />
                <div>
                  <p className="text-sm font-medium">{opt.label}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{opt.description}</p>
                </div>
                {active ? (
                  <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center bg-foreground text-background">
                    <Check className="h-3 w-3" strokeWidth={2.5} />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <SectionHeading eyebrow="Density" title="Display density" />
        <div className="border-y border-border px-1 py-6">
          <p className="text-sm text-muted-foreground">
            Compact and roomy layouts —{" "}
            <span className="text-[10.5px] uppercase tracking-[0.18em] text-foreground">
              coming soon
            </span>
            .
          </p>
        </div>
      </section>

      <section>
        <SectionHeading eyebrow="Language" title="Interface language" />
        <div className="max-w-sm space-y-2">
          <Label
            htmlFor="language"
            className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground"
          >
            Language
          </Label>
          <Select value={currentLang} onValueChange={chooseLang}>
            <SelectTrigger id="language">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="en">English</SelectItem>
              <SelectItem value="rw">Kinyarwanda (coming soon)</SelectItem>
              <SelectItem value="fr">French (coming soon)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </section>
    </div>
  );
}
