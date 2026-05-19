"use client";

import { useAuthStore } from "@/store/authStore";
import type { Role } from "@/types";

export function usePermissions() {
  const user = useAuthStore((s) => s.user);
  const role = user?.role;

  const has = (allowed: Role[]) => !!role && allowed.includes(role);

  return {
    role,
    isDirector: role === "DIRECTOR",
    isDOS: role === "DOS",
    isBursar: role === "BURSAR",
    isTeacher: role === "TEACHER",
    isAdmin: role === "ADMIN",
    has,
  };
}
