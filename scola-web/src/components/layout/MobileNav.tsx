"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useAuthStore } from "@/store/authStore";
import { useUIStore } from "@/store/uiStore";
import { useLogout } from "@/hooks/useAuth";
import { NAV_BY_ROLE } from "./nav-config";
import { cn, initials } from "@/lib/utils";

export function MobileNav() {
  const open = useUIStore((s) => s.mobileNavOpen);
  const setOpen = useUIStore((s) => s.setMobileNavOpen);
  const user = useAuthStore((s) => s.user);
  const pathname = usePathname();
  const logout = useLogout();
  const groups = user ? NAV_BY_ROLE[user.role] : [];

  const activeHref = groups
    .flatMap((g) => g.links)
    .filter((l) => pathname === l.href || pathname.startsWith(l.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="left-0 top-0 max-h-full max-w-[280px] translate-x-0 translate-y-0 rounded-none border-0 border-r border-border bg-sidebar p-0 sm:rounded-none">
        <div className="flex h-[60px] items-center border-b border-border px-4">
          <div className="leading-tight">
            <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-muted-foreground">
              Scola
            </p>
            <p className="mt-1 truncate text-[13px] font-medium tracking-tight">
              Kigali Bright Academy
            </p>
          </div>
        </div>

        <nav className="scrollbar-thin flex-1 overflow-y-auto py-4">
          {groups.map((group, gi) => (
            <div key={gi} className={cn(gi > 0 && "mt-5", "mb-0.5")}>
              {group.label ? (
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
                        onClick={() => setOpen(false)}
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
                            "h-[15px] w-[15px] shrink-0",
                            active ? "opacity-100" : "opacity-70",
                          )}
                          strokeWidth={active ? 2 : 1.6}
                        />
                        <span className="truncate">{link.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {user ? (
          <div className="border-t border-border">
            <div className="flex items-center gap-2.5 px-4 py-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-border bg-background text-[12px] font-medium tracking-wider">
                {initials(user.first_name, user.last_name)}
              </span>
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-[13px] font-medium">
                  {user.first_name} {user.last_name}
                </p>
                <p className="mt-0.5 truncate text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
                  {user.role.toLowerCase()}
                </p>
              </div>
            </div>
            <ul className="border-t border-border">
              <li>
                <Link
                  href="/dashboard/settings/profile"
                  onClick={() => setOpen(false)}
                  className="flex items-center px-4 py-2.5 text-[13.5px] text-muted-foreground transition-colors hover:text-foreground"
                >
                  My profile
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/settings/appearance"
                  onClick={() => setOpen(false)}
                  className="flex items-center px-4 py-2.5 text-[13.5px] text-muted-foreground transition-colors hover:text-foreground"
                >
                  Appearance
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    logout.mutate();
                  }}
                  className="flex w-full items-center px-4 py-2.5 text-left text-[13.5px] text-danger transition-colors hover:text-danger/80"
                >
                  Sign out
                </button>
              </li>
            </ul>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
