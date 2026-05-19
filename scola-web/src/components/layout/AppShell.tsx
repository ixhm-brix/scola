"use client";

import * as React from "react";
import { Sidebar } from "./Sidebar";
import { TopNav } from "./TopNav";
import { MobileNav } from "./MobileNav";
import { useUIStore } from "@/store/uiStore";
import { useCurrentUser } from "@/hooks/useAuth";
import { usePreferences } from "@/hooks/useTheme";
import { useTheme as useNextTheme } from "next-themes";
import { themeToNext } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const collapsed = useUIStore((s) => s.sidebarCollapsed);
  const { isLoading } = useCurrentUser();
  const prefs = usePreferences();
  const { setTheme } = useNextTheme();

  React.useEffect(() => {
    if (prefs.data?.theme) setTheme(themeToNext(prefs.data.theme));
  }, [prefs.data?.theme, setTheme]);

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <MobileNav />
      <TopNav />
      <main
        className={cn(
          "min-h-screen pt-[60px] transition-[padding] duration-200 ease-out",
          collapsed ? "md:pl-[64px]" : "md:pl-[240px]"
        )}
      >
        <div className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8 md:py-8">
          {isLoading ? null : children}
        </div>
      </main>
    </div>
  );
}
