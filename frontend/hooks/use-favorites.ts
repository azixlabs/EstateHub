"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { favoriteService } from "@/services";
import { useAuthStore } from "@/stores/auth-store";
import { useFavoritesStore } from "@/stores/favorites-store";

/** Избранное: MySQL для авторизованных, localStorage для гостей. */
export function useFavorites() {
  const user = useAuthStore((s) => s.user);
  const { guestIds, accountIds, toggleGuest, setAccountIds } = useFavoritesStore();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<number | null>(null);

  const ids = user ? accountIds : guestIds;

  const isFavorite = useCallback((id: number) => ids.includes(id), [ids]);

  const toggle = useCallback(
    async (id: number) => {
      if (!user) {
        const added = toggleGuest(id);
        toast.success(added ? "Добавлено в избранное" : "Удалено из избранного", {
          description: added ? "Войдите, чтобы сохранить избранное в аккаунте" : undefined,
        });
        return;
      }
      const wasFavorite = accountIds.includes(id);
      setPending(id);
      // оптимистичное обновление
      setAccountIds(wasFavorite ? accountIds.filter((x) => x !== id) : [id, ...accountIds]);
      try {
        const res = wasFavorite ? await favoriteService.remove(id) : await favoriteService.add(id);
        setAccountIds(res.ids);
        toast.success(wasFavorite ? "Удалено из избранного" : "Добавлено в избранное");
        queryClient.invalidateQueries({ queryKey: ["favorites"] });
      } catch (e) {
        setAccountIds(accountIds);
        toast.error(errorMessage(e));
      } finally {
        setPending(null);
      }
    },
    [user, accountIds, toggleGuest, setAccountIds, queryClient],
  );

  return { ids, count: ids.length, isFavorite, toggle, pending };
}
