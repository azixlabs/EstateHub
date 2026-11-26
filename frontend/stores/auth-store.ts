import { create } from "zustand";
import type { User } from "@/types";

interface AuthState {
  user: User | null;
  csrfToken: string | null;
  /** true, пока не выполнен первый запрос /auth/me */
  initializing: boolean;
  /** true сразу после явного выхода — защищённые разделы не перенаправляют на /login */
  signedOut: boolean;
  setSession: (user: User | null, csrfToken: string | null) => void;
  setUser: (user: User) => void;
  clear: () => void;
  signOut: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  csrfToken: null,
  initializing: true,
  signedOut: false,
  setSession: (user, csrfToken) => set({ user, csrfToken, initializing: false, signedOut: false }),
  setUser: (user) => set({ user }),
  clear: () => set({ user: null, csrfToken: null, initializing: false }),
  signOut: () => set({ user: null, csrfToken: null, initializing: false, signedOut: true }),
}));
