"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTheme as useNextTheme } from "next-themes";
import { api } from "@/lib/api";
import type { Theme, UserPreference } from "@/types";

const KEY = ["preferences"];

export function usePreferences() {
  return useQuery<UserPreference>({
    queryKey: KEY,
    queryFn: async () => (await api.get<UserPreference>("/settings/preferences")).data,
    staleTime: 60_000,
  });
}

export function useUpdatePreferences() {
  const qc = useQueryClient();
  const { setTheme } = useNextTheme();
  return useMutation({
    mutationFn: async (
      patch: Partial<Pick<UserPreference, "theme" | "language" | "email_notifications" | "sms_notifications">>
    ) => (await api.patch<UserPreference>("/settings/preferences", patch)).data,
    onSuccess: (data) => {
      qc.setQueryData(KEY, data);
      if (data.theme) setTheme(themeToNext(data.theme));
    },
  });
}

export function themeToNext(t: Theme): string {
  switch (t) {
    case "LIGHT":
      return "light";
    case "DARK":
      return "dark";
    case "ONYX":
      return "onyx";
    default:
      return "system";
  }
}
