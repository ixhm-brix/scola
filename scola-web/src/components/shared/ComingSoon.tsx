"use client";

import Link from "next/link";
import { Construction } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuthStore } from "@/store/authStore";
import { roleHome } from "@/lib/auth";

export function ComingSoon({ title, subtitle }: { title: string; subtitle?: string }) {
  const user = useAuthStore((s) => s.user);
  const home = user ? roleHome(user.role) : "/login";
  return (
    <Card className="mx-auto mt-8 max-w-xl p-10 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Construction className="h-6 w-6" />
      </div>
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {subtitle ?? "This page is part of the roadmap. The data model and API are already in place — the UI is the next step."}
      </p>
      <Button asChild className="mt-6">
        <Link href={home}>Back to overview</Link>
      </Button>
    </Card>
  );
}
