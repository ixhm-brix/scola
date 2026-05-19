"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronsUpDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn, initials } from "@/lib/utils";
import { NAV_BY_ROLE } from "./nav-config";
import { useAuthStore } from "@/store/authStore";
import { useUIStore } from "@/store/uiStore";
import { useLogout } from "@/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function Sidebar() {
  const user = useAuthStore((s) => s.user);
  const collapsed = useUIStore((s) => s.sidebarCollapsed);
  const toggle = useUIStore((s) => s.toggleSidebar);
  const pathname = usePathname();
  const logout = useLogout();
  const groups = user ? NAV_BY_ROLE[user.role] : [];

  // Longest matching href wins (so /dashboard/director/students highlights
  // "Students", not also "Overview").
  const activeHref = groups
    .flatMap((g) => g.links)
    .filter((l) => pathname === l.href || pathname.startsWith(l.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-border bg-sidebar transition-[width] duration-200 ease-out md:flex",
        collapsed ? "w-[64px]" : "w-[240px]",
      )}
    >
      {/* Top — school identity */}
      <div className="flex h-[60px] shrink-0 items-center border-b border-border px-4">
        {collapsed ? (
          <div className="flex h-full w-full items-center justify-center">
            <span className="text-base font-medium tracking-tight">E</span>
          </div>
        ) : (
          <div className="leading-tight">
            <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-muted-foreground">
              Scola
            </p>
            <p className="mt-1 truncate text-[13px] font-medium tracking-tight">
              Kigali Bright Academy
            </p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="scrollbar-thin flex-1 overflow-y-auto py-4">
        {groups.map((group, gi) => (
          <div key={gi} className={cn(gi > 0 && "mt-5", "mb-0.5")}>
            {group.label && !collapsed ? (
              <p className="px-4 pb-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground/70">
                {group.label}
              </p>
            ) : null}
            <ul>
              {group.links.map((link) => {
                const active = link.href === activeHref;
                const Icon = link.icon;
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      title={collapsed ? link.label : undefined}
                      className={cn(
                        "group relative flex items-center gap-3 px-4 py-2 text-[13.5px] transition-colors",
                        active
                          ? "font-medium text-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-r",
                          active ? "bg-foreground" : "bg-transparent",
                        )}
                      />
                      <Icon
                        className={cn(
                          "h-[15px] w-[15px] shrink-0 transition-opacity",
                          active ? "opacity-100" : "opacity-70 group-hover:opacity-100",
                        )}
                        strokeWidth={active ? 2 : 1.6}
                      />
                      {!collapsed && <span className="truncate">{link.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom — profile dropdown */}
      <div className="border-t border-border">
        {user ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  "flex w-full items-center gap-2.5 py-2.5 text-left transition-colors hover:bg-accent/40",
                  collapsed ? "justify-center px-0" : "px-3",
                )}
              >
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-border bg-background text-[11px] font-medium tracking-wider">
                  {initials(user.first_name, user.last_name)}
                </span>
                {!collapsed && (
                  <>
                    <div className="min-w-0 flex-1 leading-tight">
                      <p className="truncate text-[13px] font-medium">
                        {user.first_name} {user.last_name}
                      </p>
                      <p className="mt-0.5 truncate text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
                        {user.role.toLowerCase()}
                      </p>
                    </div>
                    <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  </>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start" className="w-56">
              <DropdownMenuLabel>
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-medium">
                    {user.first_name} {user.last_name}
                  </span>
                  <Badge variant="secondary" className="w-fit text-[10px]">
                    {user.role}
                  </Badge>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/dashboard/settings/profile">My profile</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/dashboard/settings/appearance">Appearance</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/dashboard/settings/profile">Settings</Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => logout.mutate()}
                className="text-danger focus:text-danger"
              >
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}

        <button
          type="button"
          onClick={toggle}
          className={cn(
            "flex h-9 w-full items-center border-t border-border text-[11px] uppercase tracking-[0.18em] text-muted-foreground transition-colors hover:text-foreground",
            collapsed ? "justify-center" : "justify-between px-4",
          )}
          aria-label="Toggle sidebar"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-3.5 w-3.5" />
          ) : (
            <>
              <span>Collapse</span>
              <PanelLeftClose className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
