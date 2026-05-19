"use client";

import * as React from "react";
import Link from "next/link";
import { Bell, Menu, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useUIStore } from "@/store/uiStore";

export function TopNav() {
  const setMobileNavOpen = useUIStore((s) => s.setMobileNavOpen);

  return (
    <header className="fixed inset-x-0 top-0 z-20 h-[60px] border-b border-border bg-background">
      <div className="flex h-full items-center gap-3 px-3 md:pl-[256px] md:pr-6">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <Link href="/dashboard/director" className="flex items-baseline gap-2 md:hidden">
          <span className="text-[10px] font-medium uppercase tracking-[0.22em] text-muted-foreground">
            Scola
          </span>
          <span className="text-sm font-medium tracking-tight">Kigali Bright</span>
        </Link>

        <div className="relative ml-auto hidden w-full max-w-md md:block">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search students, staff, invoices… (⌘K)" className="pl-9" />
        </div>

        <div className="ml-auto flex items-center md:ml-3">
          <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
            <Bell className="h-5 w-5" />
            <Badge
              variant="danger"
              className="absolute -right-0.5 -top-0.5 h-4 min-w-4 justify-center px-1 text-[10px]"
            >
              3
            </Badge>
          </Button>
        </div>
      </div>
    </header>
  );
}
