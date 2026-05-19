import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { CurrentUser } from "@/types";

interface AuthState {
  user: CurrentUser | null;
  setUser: (u: CurrentUser | null) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      setUser: (u) => set({ user: u }),
      clear: () => set({ user: null }),
    }),
    { name: "scola-auth", storage: createJSONStorage(() => localStorage) }
  )
);
