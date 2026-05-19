"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PageIntro } from "@/components/shared/editorial";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard/settings/profile", label: "Profile" },
  { href: "/dashboard/settings/appearance", label: "Appearance" },
  { href: "/dashboard/settings/notifications", label: "Notifications" },
  { href: "/dashboard/settings/security", label: "Security" },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div>
      <PageIntro
        eyebrow="Account"
        title="Settings"
        subtitle="Profile, appearance, notifications and security — all in one place."
      />
      <div className="grid gap-10 md:grid-cols-[200px_1fr]">
        <nav>
          <ul className="border-l border-border">
            {NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "relative -ml-px flex border-l py-2 pl-4 text-sm transition-colors",
                      active
                        ? "border-foreground font-medium text-foreground"
                        : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="min-h-[320px]">{children}</div>
      </div>
    </div>
  );
}
