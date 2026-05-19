"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTheme as useNextTheme } from "next-themes";
import { api } from "@/lib/api";
import { clearTokens, roleHome, setTokens } from "@/lib/auth";
import { useAuthStore } from "@/store/authStore";
import { themeToNext } from "@/hooks/useTheme";
import type { CurrentUser, TokenPair } from "@/types";

export function useCurrentUser() {
  const setUser = useAuthStore((s) => s.setUser);
  return useQuery<CurrentUser>({
    queryKey: ["me"],
    queryFn: async () => {
      const res = await api.get<CurrentUser>("/auth/me");
      setUser(res.data);
      return res.data;
    },
    retry: false,
    staleTime: 5 * 60_000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export function useLogin() {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);
  const { setTheme } = useNextTheme();
  return useMutation({
    mutationFn: async (input: { email: string; password: string }) => {
      const res = await api.post<TokenPair>("/auth/login", input);
      return res.data;
    },
    onSuccess: (data) => {
      setTokens(data.access_token, data.refresh_token);
      setUser(data.user);
      // Apply this user's preferred theme immediately so we never inherit the
      // previous user's choice from localStorage.
      if (data.user.preferences?.theme) {
        setTheme(themeToNext(data.user.preferences.theme));
      } else {
        setTheme("light");
      }
      router.replace(roleHome(data.user.role));
    },
  });
}

export function useLogout() {
  const qc = useQueryClient();
  const clear = useAuthStore((s) => s.clear);
  const { setTheme } = useNextTheme();
  return useMutation({
    mutationFn: async () => {
      try {
        await api.post("/auth/logout");
      } catch {
        /* best-effort */
      }
    },
    onSettled: () => {
      clearTokens();
      clear();
      qc.clear();
      // Reset to default so the next user (or login screen) starts neutral.
      setTheme("light");
      // Hard navigation so the browser re-evaluates middleware with cleared cookies.
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
    },
  });
}
