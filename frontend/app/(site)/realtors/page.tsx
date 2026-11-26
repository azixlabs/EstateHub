"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search, Star, UserSearch } from "lucide-react";
import { Stagger, StaggerItem } from "@/components/shared/motion";
import { SmartImage } from "@/components/shared/smart-image";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/misc";
import { useDebounce } from "@/hooks/use-lookups";
import { errorMessage } from "@/lib/api";
import { pluralize } from "@/lib/utils";
import { realtorService } from "@/services";

export default function RealtorsPage() {
  const [q, setQ] = useState("");
  const debounced = useDebounce(q, 350);
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["realtors", debounced], queryFn: () => realtorService.list(debounced || undefined) });

  return (
    <div className="container-page pb-10 pt-8 lg:pt-12">
      <div className="grid gap-8 border-b border-line pb-10 lg:grid-cols-[1.3fr_1fr] lg:items-end">
        <div>
          <p className="eyebrow">Команда EstateHub</p>
          <h1 className="display mt-3 text-[2.3rem] leading-tight sm:text-[3rem]">Риелторы агентства</h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted">
            У каждого специалиста своя экспертиза: новостройки, частные дома, аренда или коммерческая недвижимость. Выберите того, кто лучше знает ваш запрос.
          </p>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Имя или специализация" className="h-12 pl-10" aria-label="Поиск риелтора" />
        </div>
      </div>

      {error ? (
        <ErrorState className="mt-10" message={errorMessage(error)} onRetry={() => refetch()} />
      ) : isLoading ? (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[3/4] rounded-md" />
          ))}
        </div>
      ) : !data?.length ? (
        <EmptyState className="mt-10" icon={UserSearch} title="Риелторы не найдены" description="Попробуйте изменить запрос" />
      ) : (
        <Stagger className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {data.map((r) => (
            <StaggerItem key={r.id}>
              <Link href={`/realtors/${r.id}`} className="group block">
                <div className="relative aspect-[3/4] overflow-hidden rounded-md bg-sand">
                  <SmartImage src={r.avatar_url} alt={r.name} sizes="(max-width: 640px) 100vw, 25vw" className="group-hover:scale-[1.04]" />
                  {r.rating && (
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-xs bg-white/92 px-2 py-1 text-xs font-bold">
                      <Star className="size-3 fill-gold text-gold" aria-hidden /> {r.rating.toFixed(1)}
                    </span>
                  )}
                </div>
                <p className="mt-4 text-lg font-semibold group-hover:text-forest">{r.name}</p>
                <p className="text-sm text-muted">{r.position}</p>
                <p className="mt-2 text-[13px] text-ink-soft">{r.specialization}</p>
                <div className="mt-3 flex gap-4 border-t border-line pt-3 text-xs text-muted">
                  <span>
                    <b className="text-ink">{r.experience_years}</b> {pluralize(r.experience_years, ["год", "года", "лет"])} опыта
                  </span>
                  <span>
                    <b className="text-ink">{r.active_properties}</b> {pluralize(r.active_properties, ["объект", "объекта", "объектов"])}
                  </span>
                </div>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </div>
  );
}
