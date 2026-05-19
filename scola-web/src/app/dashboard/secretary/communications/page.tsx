"use client";

import * as React from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";

import {
  Eyebrow,
  GhostButton,
  InkButton,
  PageIntro,
  PulseCell,
  PulseStrip,
  SectionHeading,
  Sparkline,
  Stat,
  StatusDot,
  Sub,
} from "@/components/shared/editorial";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface Broadcast {
  id: string;
  channel: "SMS" | "Email";
  audience: string;
  subject: string;
  sentAt: string;
  delivered: number;
  total: number;
}

const RECENT: Broadcast[] = [
  { id: "1", channel: "SMS", audience: "All parents — P3A", subject: "Reminder: PTA meeting tomorrow 14:00", sentAt: "2026-05-15 09:12", delivered: 39, total: 40 },
  { id: "2", channel: "Email", audience: "All staff", subject: "Term 2 calendar uploaded", sentAt: "2026-05-14 16:30", delivered: 12, total: 12 },
  { id: "3", channel: "SMS", audience: "S2A guardians", subject: "Outstanding fees — kindly settle by Friday", sentAt: "2026-05-13 10:00", delivered: 35, total: 38 },
  { id: "4", channel: "Email", audience: "Director, DOS", subject: "Visitor sign-in summary — May 12", sentAt: "2026-05-12 17:45", delivered: 2, total: 2 },
];

const AUDIENCES = [
  "All parents",
  "All staff",
  "Teachers only",
  "Specific class",
  "Specific student parents",
];

export default function CommunicationsPage() {
  const [channel, setChannel] = React.useState<"SMS" | "Email">("SMS");
  const [audience, setAudience] = React.useState(AUDIENCES[0]);
  const [body, setBody] = React.useState("");
  const charLimit = channel === "SMS" ? 160 : 5000;
  const tooLong = body.length > charLimit;

  function send() {
    if (!body.trim()) {
      toast.error("Message body is empty");
      return;
    }
    if (tooLong) {
      toast.error(`Too long — limit is ${charLimit} chars for ${channel}`);
      return;
    }
    toast.success(`${channel} queued to "${audience}"`);
    setBody("");
  }

  const totalSent = RECENT.reduce((s, r) => s + r.delivered, 0);
  const smsCount = RECENT.filter((r) => r.channel === "SMS").length;
  const emailCount = RECENT.filter((r) => r.channel === "Email").length;
  const trend = [12, 8, 15, 22, 18, 25, 30];

  return (
    <div>
      <PageIntro
        eyebrow="Secretary · Outbound"
        title="Communications"
        subtitle="Reach parents and staff over SMS or email — one-off or to groups."
      />

      <PulseStrip>
        <PulseCell label="Sent this week">
          <div className="flex items-end gap-3">
            <Stat value={totalSent} />
            <Sparkline values={trend} className="text-success" />
          </div>
          <Sub>messages delivered</Sub>
        </PulseCell>
        <PulseCell label="SMS broadcasts">
          <Stat value={smsCount} />
          <Sub>this week</Sub>
        </PulseCell>
        <PulseCell label="Email broadcasts">
          <Stat value={emailCount} />
          <Sub>this week</Sub>
        </PulseCell>
        <PulseCell label="Failed">
          <Stat value={RECENT.reduce((s, r) => s + (r.total - r.delivered), 0)} />
          <Sub>need a retry</Sub>
        </PulseCell>
      </PulseStrip>

      <section className="mb-12">
        <SectionHeading eyebrow="Compose" title="New broadcast" />
        <div className="grid gap-4 border-y border-border px-1 py-6 md:grid-cols-[200px_200px_1fr]">
          <div className="space-y-1.5">
            <Label className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Channel
            </Label>
            <Select value={channel} onValueChange={(v) => setChannel(v as "SMS" | "Email")}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="SMS">SMS</SelectItem>
                <SelectItem value="Email">Email</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Audience
            </Label>
            <Select value={audience} onValueChange={setAudience}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {AUDIENCES.map((a) => (
                  <SelectItem key={a} value={a}>
                    {a}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              {channel === "SMS" ? "Message" : "Subject & body"}
            </Label>
            {channel === "Email" ? (
              <Input placeholder="Subject" className="mb-2" />
            ) : null}
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={4}
              placeholder={
                channel === "SMS"
                  ? "Keep it short — 160 characters or less."
                  : "Write the email body…"
              }
              className={cn(
                "w-full border border-input bg-background p-3 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-ring",
              )}
            />
            <div className="flex items-center justify-between text-[11px]">
              <span className={cn("text-muted-foreground", tooLong && "text-danger")}>
                {body.length} / {charLimit}
              </span>
              <div className="flex items-center gap-2">
                <GhostButton className="h-8 text-xs">Save draft</GhostButton>
                <InkButton onClick={send} className="h-8 text-xs">
                  <Send className="h-3 w-3" />
                  Send
                </InkButton>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <SectionHeading eyebrow="History" title="Recent broadcasts" />
        <ul className="border-y border-border divide-y divide-border/60">
          {RECENT.map((b) => {
            const failed = b.total - b.delivered;
            return (
              <li
                key={b.id}
                className="grid grid-cols-[60px_1fr_140px_auto] items-center gap-4 px-1 py-3"
              >
                <Eyebrow>{b.channel}</Eyebrow>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium leading-tight">{b.subject}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{b.audience}</p>
                </div>
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">{b.sentAt}</span>
                <StatusDot tone={failed === 0 ? "success" : "warning"}>
                  {b.delivered}/{b.total}
                </StatusDot>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
