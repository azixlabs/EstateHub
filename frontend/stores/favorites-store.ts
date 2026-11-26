import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

interface FavoritesState {
  /** Избранное гостя (localStorage) — синхронизируется с аккаунтом после входа */
  guestIds: number[];
  /** Избранное авторизованного пользователя (из MySQL) */
  accountIds: number[];
  toggleGuest: (id: number) => boolean;
  setAccountIds: (ids: number[]) => void;
  clearGuest: () => void;
}

export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set, get) => ({
      guestIds: [],
      accountIds: [],
      toggleGuest: (id) => {
        const exists = get().guestIds.includes(id);
        set({ guestIds: exists ? get().guestIds.filter((x) => x !== id) : [id, ...get().guestIds].slice(0, 100) });
        return !exists;
      },
      setAccountIds: (ids) => set({ accountIds: ids }),
      clearGuest: () => set({ guestIds: [] }),
    }),
    {
      name: "estatehub-favorites",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ guestIds: s.guestIds }),
    },
  ),
);
