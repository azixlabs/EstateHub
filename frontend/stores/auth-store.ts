import { create } from "zustand";
import type { User } from "@/types";

interface AuthState {
  user: User | null;
  csrfToken: string | null;
  /** true, пока не выполнен первый запрос /auth/me */
  initializing: boolean;
  setSession: (user: User | null, csrfToken: string | null) => void;
  setUser: (user: User) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  csrfToken: null,
  initializing: true,
  setSession: (user, csrfToken) => set({ user, csrfToken, initializing: false }),
  setUser: (user) => set({ user }),
  clear: () => set({ user: null, csrfToken: null, initializing: false }),
}));
