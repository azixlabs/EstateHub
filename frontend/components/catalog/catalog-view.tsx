"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { LayoutGrid, List, Map as MapIcon, SearchX, SlidersHorizontal, X } from "lucide-react";
import { useMemo, useState } from "react";
import { CatalogFilters } from "@/components/catalog/filters";
import { useCatalogParams, FILTER_KEYS } from "@/components/catalog/use-catalog-params";
import { PropertyCard, PropertyCardSkeleton, PropertyRow } from "@/components/property/property-card";
import { PropertyMap } from "@/components/property/property-map";
import { EmptyState, ErrorState, Pagination } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTitle, DialogTrigger, SheetContent } from "@/components/ui/dialog";
import { NativeSelect } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/misc";
import { useDistricts, usePropertyTypes } from "@/hooks/use-lookups";
import { errorMessage } from "@/lib/api";
import { RENOVATION, SORT_OPTIONS } from "@/lib/constants";
import { formatCompactKgs, formatNumber } from "@/lib/format";
import { cn, pluralize } from "@/lib/utils";
import { propertyService } from "@/services";
import type { PropertyListItem, Renovation } from "@/types";

const PER_PAGE = 12;

function markerLabel(p: PropertyListItem) {
  return p.currency === "USD" ? `$${Math.round(p.price / 1000)}k` : formatCompactKgs(p.price_kgs);
}

/** Активные фильтры в виде «чипов» над результатами. */
function ActiveChips() {
  const { params, update, toggleInList } = useCatalogParams();
  const { data: types } = usePropertyTypes();
  const { data: districts } = useDistricts();
  const chips: { key: string; label: string; remove: () => void }[] = [];
  if (params.q) chips.push({ key: "q", label: `«${params.q}»`, remove: () => update({ q: "" }) });
  if (params.deal) chips.push({ key: "deal", label: params.deal === "sale" ? "Продажа" : "Аренда", remove: () => update({ deal: "" }) });
  (params.type ?? "").split(",").filter(Boolean).forEach((s) => chips.push({ key: `t-${s}`, label: types?.find((t) => t.slug === s)?.name ?? s, remove: () => toggleInList("type", s) }));
  (params.district ?? "").split(",").filter(Boolean).forEach((s) => chips.push({ key: `d-${s}`, label: districts?.find((d) => d.slug === s)?.name ?? s, remove: () => toggleInList("district", s) }));
  if (params.price_min || params.price_max)
    chips.push({ key: "price", label: `${params.price_min ? `от ${formatNumber(+params.price_min)}` : ""} ${params.price_max ? `до ${formatNumber(+params.price_max)}` : ""} сом`.trim(), remove: () => update({ price_min: "", price_max: "" }) });
  (params.rooms ?? "").split(",").filter(Boolean).forEach((r) => chips.push({ key: `r-${r}`, label: r === "0" ? "Студия" : `${r} комн.`, remove: () => toggleInList("rooms", r) }));
  if (params.area_min || params.area_max) chips.push({ key: "area", label: `Площадь ${params.area_min ?? "0"}–${params.area_max ?? "∞"} м²`, remove: () => update({ area_min: "", area_max: "" }) });
  if (params.floor_min || params.floor_max) chips.push({ key: "floor", label: `Этаж ${params.floor_min ?? "1"}–${params.floor_max ?? "∞"}`, remove: () => update({ floor_min: "", floor_max: "" }) });
  (params.renovation ?? "").split(",").filter(Boolean).forEach((r) => chips.push({ key: `rn-${r}`, label: RENOVATION[r as Renovation] ?? r, remove: () => toggleInList("renovation", r) }));
  if (params.furnished) chips.push({ key: "furn", label: params.furnished === "1" ? "С мебелью" : "Без мебели", remove: () => update({ furnished: "" }) });
  if (params.year_min || params.year_max) chips.push({ key: "year", label: `Год ${params.year_min ?? "…"}–${params.year_max ?? "…"}`, remove: () => update({ year_min: "", year_max: "" }) });
  if (params.available) chips.push({ key: "av", label: "Только доступные", remove: () => update({ available: "" }) });
  if (!chips.length) return null;
  return (
    <div className="mb-6 flex flex-wrap gap-2">
      {chips.map((c) => (
        <button key={c.key} onClick={c.remove} className="inline-flex items-center gap-1.5 rounded-sm border border-line bg-surface py-1.5 pl-3 pr-2 text-[13px] font-medium transition hover:border-ink" aria-label={`Убрать фильтр: ${c.label}`}>
          {c.label}
          <X className="size-3.5 text-muted" aria-hidden />
        </button>
      ))}
    </div>
  );
}

export function CatalogView() {
  const { params, update, reset, activeCount } = useCatalogParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);
  const view = (params.view as "grid" | "list" | "map") ?? "grid";
  const page = Number(params.page ?? 1);

  const filterParams = useMemo(() => {
    const out: Record<string, string> = {};
    FILTER_KEYS.forEach((k) => {
      if (params[k]) out[k] = params[k]!;
    });
    return out;
  }, [params]);

  const listQuery = useQuery({
    queryKey: ["properties", "catalog", filterParams, params.sort, page],
    queryFn: () => propertyService.list({ ...filterParams, sort: params.sort ?? "newest", page, per_page: PER_PAGE }),
    placeholderData: keepPreviousData,
  });

  const mapQuery = useQuery({
    queryKey: ["properties", "map", filterParams],
    queryFn: () => propertyService.map(filterParams),
    enabled: view === "map",
    placeholderData: keepPreviousData,
  });

  const total = listQuery.data?.meta.total ?? 0;
  const items = listQuery.data?.data ?? [];
  const heading = params.deal === "sale" ? "Купить недвижимость" : params.deal === "rent" ? "Аренда недвижимости" : "Каталог недвижимости";

  const points = (mapQuery.data ?? [])
    .filter((p) => p.latitude && p.longitude)
    .map((p) => ({ id: p.id, lat: p.latitude!, lng: p.longitude!, label: markerLabel(p), property: p }));

  return (
    <div className="container-page pb-10 pt-8 lg:pt-12">
      <div className="flex flex-col gap-2 border-b border-line pb-8">
        <p className="eyebrow">Бишкек</p>
        <h1 className="display text-[2.3rem] leading-tight sm:text-[3rem]">{heading}</h1>
        <p className="text-[15px] text-muted" aria-live="polite">
          {listQuery.isLoading ? (
            <span className="skeleton inline-block h-4 w-40 align-middle" />
          ) : (
            <>
              Найдено <span className="font-semibold text-ink">{total}</span> {pluralize(total, ["объект", "объекта", "объектов"])}
            </>
          )}
        </p>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[280px_1fr]">
        <aside className="hidden lg:block" aria-label="Фильтры">
          <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto pr-3 [scrollbar-width:thin]">
            <CatalogFilters />
          </div>
        </aside>

        <div className="min-w-0">
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <Dialog open={filtersOpen} onOpenChange={setFiltersOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="lg:hidden">
                  <SlidersHorizontal /> Фильтры
                  {activeCount > 0 && <span className="grid size-5 place-items-center rounded-full bg-ink text-[10px] text-white">{activeCount}</span>}
                </Button>
              </DialogTrigger>
              <SheetContent side="left" className="w-[min(380px,92vw)]" aria-describedby={undefined}>
                <DialogTitle className="border-b border-line px-5 py-5 text-lg">Фильтры</DialogTitle>
                <div className="flex-1 overflow-y-auto px-5 py-5">
                  <CatalogFilters />
                </div>
                <div className="grid grid-cols-2 gap-2 border-t border-line p-4">
                  <Button variant="outline" onClick={reset}>
                    Сбросить
                  </Button>
                  <Button onClick={() => setFiltersOpen(false)}>Показать {total}</Button>
                </div>
              </SheetContent>
            </Dialog>

            <label className="flex items-center gap-2 text-sm">
              <span className="hidden text-muted sm:inline">Сортировка:</span>
              <NativeSelect value={params.sort ?? "newest"} onChange={(e) => update({ sort: e.target.value })} className="h-10 w-auto min-w-48" aria-label="Сортировка">
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </NativeSelect>
            </label>

            <div className="ml-auto flex rounded-sm border border-line bg-surface p-1" role="group" aria-label="Режим отображения">
              {[
                { v: "grid", icon: LayoutGrid, l: "Сетка" },
                { v: "list", icon: List, l: "Список" },
                { v: "map", icon: MapIcon, l: "Карта" },
              ].map((o) => (
                <button
                  key={o.v}
                  onClick={() => update({ view: o.v === "grid" ? "" : o.v }, { resetPage: false })}
                  aria-pressed={view === o.v}
                  className={cn("flex h-8 items-center gap-1.5 rounded-xs px-2.5 text-[13px] font-semibold transition", view === o.v ? "bg-ink text-white" : "text-muted hover:text-ink")}
                >
                  <o.icon className="size-4" aria-hidden />
                  <span className="hidden sm:inline">{o.l}</span>
                </button>
              ))}
            </div>
          </div>

          <ActiveChips />

          {listQuery.error ? (
            <ErrorState message={errorMessage(listQuery.error)} onRetry={() => listQuery.refetch()} />
          ) : view === "map" ? (
            <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
              <div className="h-[560px] overflow-hidden rounded-md border border-line xl:h-[calc(100dvh-14rem)] xl:min-h-[560px]">
                {mapQuery.isLoading ? <Skeleton className="size-full rounded-none" /> : <PropertyMap points={points} activeId={hovered} className="size-full" />}
              </div>
              <div className="max-h-[calc(100dvh-14rem)] min-h-[560px] space-y-3 overflow-y-auto pr-1 max-xl:hidden">
                {(mapQuery.data ?? []).map((p) => (
                  <div key={p.id} onMouseEnter={() => setHovered(p.id)} onMouseLeave={() => setHovered(null)}>
                    <PropertyCard p={p} />
                  </div>
                ))}
              </div>
              {!mapQuery.isLoading && points.length === 0 && <EmptyState icon={SearchX} title="На карте нет объектов" description="Измените параметры поиска" className="xl:col-span-2" />}
            </div>
          ) : listQuery.isLoading ? (
            <div className={cn("grid gap-5", view === "grid" ? "sm:grid-cols-2 xl:grid-cols-3" : "")}>
              {Array.from({ length: 6 }).map((_, i) => (
                <PropertyCardSkeleton key={i} />
              ))}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="Ничего не найдено"
              description="Попробуйте расширить диапазон цены, выбрать другой район или сбросить часть фильтров."
              action={activeCount ? { label: "Сбросить фильтры", onClick: reset } : undefined}
            />
          ) : (
            <>
              <motion.div className={cn("grid gap-5 transition-opacity", view === "grid" ? "sm:grid-cols-2 xl:grid-cols-3" : "", listQuery.isPlaceholderData && "opacity-60")}>
                <AnimatePresence mode="popLayout">
                  {items.map((p, i) => (
                    <motion.div key={p.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, delay: Math.min(i, 8) * 0.04 }}>
                      {view === "grid" ? <PropertyCard p={p} priority={i < 3} className="h-full" /> : <PropertyRow p={p} />}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>
              <Pagination
                className="mt-12"
                page={page}
                lastPage={listQuery.data?.meta.last_page ?? 1}
                onChange={(p) => {
                  update({ page: p === 1 ? "" : String(p) }, { resetPage: false });
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
