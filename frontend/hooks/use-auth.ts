"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { toast } from "sonner";
import { authService, favoriteService, type SessionPayload } from "@/services";
import { useAuthStore } from "@/stores/auth-store";
import { useFavoritesStore } from "@/stores/favorites-store";
import type { Role } from "@/types";

/** Переносит гостевое избранное (localStorage) в аккаунт и загружает избранное из MySQL. */
export async function syncFavorites() {
  const { guestIds, clearGuest, setAccountIds } = useFavoritesStore.getState();
  try {
    if (guestIds.length) {
      const ids = await favoriteService.sync(guestIds);
      clearGuest();
      setAccountIds(ids);
    } else {
      setAccountIds(await favoriteService.ids());
    }
  } catch {
    // избранное не критично для входа — пользователь увидит его при следующей загрузке
    setAccountIds([]);
  }
}

export function homeForRole(role: Role): string {
  if (role === "admin") return "/admin";
  if (role === "realtor") return "/realtor";
  return "/account";
}

export function useAuth() {
  const { user, initializing, setSession, signOut } = useAuthStore();
  const queryClient = useQueryClient();
  const router = useRouter();

  const startSession = useCallback(
    async (session: SessionPayload) => {
      setSession(session.user, session.csrf_token);
      await syncFavorites();
      await queryClient.invalidateQueries();
    },
    [queryClient, setSession],
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const session = await authService.login({ email, password });
      await startSession(session);
      return session.user;
    },
    [startSession],
  );

  const register = useCallback(
    async (body: { name: string; email: string; phone?: string; password: string }) => {
      const session = await authService.register(body);
      await startSession(session);
      return session.user;
    },
    [startSession],
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      signOut();
      useFavoritesStore.getState().setAccountIds([]);
      queryClient.clear();
      toast.success("Вы вышли из аккаунта");
      router.push("/");
    }
  }, [signOut, queryClient, router]);

  return { user, initializing, isAuthenticated: !!user, login, register, logout };
}
