"use client";

import { toast } from "sonner";
import {
  GhostButton,
  InkButton,
  SectionHeading,
} from "@/components/shared/editorial";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLogout } from "@/hooks/useAuth";

export default function SecurityPage() {
  const logout = useLogout();

  return (
    <div className="space-y-10">
      <section>
        <SectionHeading eyebrow="Password" title="Change password" />
        <div className="space-y-4 border-y border-border px-1 py-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label
                htmlFor="current"
                className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground"
              >
                Current password
              </Label>
              <Input id="current" type="password" />
            </div>
            <div className="space-y-1.5">
              <Label
                htmlFor="next"
                className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground"
              >
                New password
              </Label>
              <Input id="next" type="password" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <InkButton
              onClick={() => toast.info("Contact your administrator to change your password.")}
            >
              Update password
            </InkButton>
            <p className="text-xs text-muted-foreground">
              Password changes flow through your school administrator for now.
            </p>
          </div>
        </div>
      </section>

      <section>
        <SectionHeading eyebrow="Session" title="Sign out" />
        <div className="flex flex-wrap items-center justify-between gap-4 border-y border-border px-1 py-6">
          <p className="max-w-md text-sm text-muted-foreground">
            End your session on this device. You will need to sign in again next time you visit.
          </p>
          <GhostButton onClick={() => logout.mutate()} className="text-danger hover:text-danger">
            Sign out
          </GhostButton>
        </div>
      </section>
    </div>
  );
}
