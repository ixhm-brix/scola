"use client";

import { Monogram, SectionHeading, StatusDot } from "@/components/shared/editorial";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCurrentUser } from "@/hooks/useAuth";

export default function ProfilePage() {
  const { data: user } = useCurrentUser();
  return (
    <div>
      <SectionHeading eyebrow="You" title="Profile" />

      <div className="border-y border-border px-1 py-6">
        <div className="flex items-center gap-4">
          <Monogram first={user?.first_name} last={user?.last_name} className="h-12 w-12 text-sm" />
          <div>
            <p className="text-base font-medium leading-tight">
              {user?.first_name} {user?.last_name}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{user?.email}</p>
            <div className="mt-2">
              <StatusDot tone="success">{user?.role}</StatusDot>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            First name
          </Label>
          <Input defaultValue={user?.first_name ?? ""} disabled />
        </div>
        <div className="space-y-1.5">
          <Label className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Last name
          </Label>
          <Input defaultValue={user?.last_name ?? ""} disabled />
        </div>
        <div className="space-y-1.5 md:col-span-2">
          <Label className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Email
          </Label>
          <Input defaultValue={user?.email ?? ""} disabled />
        </div>
      </div>

      <p className="mt-6 text-xs text-muted-foreground">
        Profile details are managed by your school administrator. Reach out to them for changes.
      </p>
    </div>
  );
}
