"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

export const FILTER_KEYS = [
  "q",
  "deal",
  "type",
  "district",
  "price_min",
  "price_max",
  "rooms",
  "area_min",
  "area_max",
  "floor_min",
  "floor_max",
  "renovation",
  "furnished",
  "year_min",
  "year_max",
  "available",
] as const;

export type FilterKey = (typeof FILTER_KEYS)[number];
export type CatalogParams = Partial<Record<FilterKey | "sort" | "page" | "view", string>>;

/** Параметры каталога хранятся в URL — ссылкой на подборку можно поделиться. */
export function useCatalogParams() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const params = useMemo(() => {
    const out: CatalogParams = {};
    searchParams.forEach((value, key) => {
      if (value !== "") out[key as keyof CatalogParams] = value;
    });
    return out;
  }, [searchParams]);

  const update = useCallback(
    (patch: CatalogParams, { resetPage = true }: { resetPage?: boolean } = {}) => {
      const next = new URLSearchParams(searchParams.toString());
      Object.entries(patch).forEach(([k, v]) => {
        if (v === undefined || v === null || v === "") next.delete(k);
        else next.set(k, v);
      });
      if (resetPage && !("page" in patch)) next.delete("page");
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [searchParams, router, pathname],
  );

  const reset = useCallback(() => {
    const next = new URLSearchParams();
    if (params.view) next.set("view", params.view);
    if (params.sort) next.set("sort", params.sort);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [params.view, params.sort, router, pathname]);

  const activeCount = FILTER_KEYS.filter((k) => params[k]).length;

  /** Переключение значения в списке через запятую (мультивыбор). */
  const toggleInList = useCallback(
    (key: FilterKey, value: string) => {
      const list = (params[key] ?? "").split(",").filter(Boolean);
      const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
      update({ [key]: next.join(",") });
    },
    [params, update],
  );

  return { params, update, reset, activeCount, toggleInList };
}
