"use client";

import { toast } from "sonner";
import { SectionHeading } from "@/components/shared/editorial";
import { Switch } from "@/components/ui/switch";
import { usePreferences, useUpdatePreferences } from "@/hooks/useTheme";

export default function NotificationsPage() {
  const prefs = usePreferences();
  const update = useUpdatePreferences();

  function set(key: "email_notifications" | "sms_notifications", value: boolean) {
    update.mutate({ [key]: value } as any, {
      onSuccess: () => toast.success("Preferences saved"),
    });
  }

  const rows: {
    key: "email_notifications" | "sms_notifications";
    label: string;
    description: string;
  }[] = [
    {
      key: "email_notifications",
      label: "Email",
      description: "Term reports, fee receipts and account activity.",
    },
    {
      key: "sms_notifications",
      label: "SMS",
      description: "Time-sensitive alerts, sent to your phone.",
    },
  ];

  return (
    <div>
      <SectionHeading eyebrow="Channels" title="How we reach you" />
      <ul className="border-y border-border divide-y divide-border/60">
        {rows.map((r) => (
          <li key={r.key} className="flex items-center justify-between gap-6 px-1 py-4">
            <div>
              <p className="text-sm font-medium leading-tight">{r.label}</p>
              <p className="mt-1 text-xs text-muted-foreground">{r.description}</p>
            </div>
            <Switch
              checked={!!prefs.data?.[r.key]}
              onCheckedChange={(v) => set(r.key, v)}
              disabled={prefs.isLoading || update.isPending}
            />
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted-foreground">
        These preferences apply across the entire product. You can change them anytime.
      </p>
    </div>
  );
}
