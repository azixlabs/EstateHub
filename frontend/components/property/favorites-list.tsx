"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Heart, Info } from "lucide-react";
import { PropertyCard, PropertyCardSkeleton } from "@/components/property/property-card";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { useFavorites } from "@/hooks/use-favorites";
import { errorMessage } from "@/lib/api";
import { favoriteService, propertyService } from "@/services";
import { useAuthStore } from "@/stores/auth-store";

export function FavoritesList() {
  const { user, initializing } = useAuthStore();
  const { ids } = useFavorites();

  const accountQuery = useQuery({ queryKey: ["favorites", "list"], queryFn: favoriteService.list, enabled: !!user });
  const guestQuery = useQuery({
    queryKey: ["favorites", "guest", ids],
    queryFn: () => propertyService.byIds(ids),
    enabled: !initializing && !user && ids.length > 0,
  });

  const query = user ? accountQuery : guestQuery;
  // объекты, удалённые из избранного на этой странице, скрываются сразу
  const items = (query.data ?? []).filter((p) => ids.includes(p.id));
  const loading = initializing || (query.isLoading && (user || ids.length > 0));

  if (query.error) return <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} />;
  if (loading)
    return (
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <PropertyCardSkeleton key={i} />
        ))}
      </div>
    );
  if (!items.length)
    return (
      <EmptyState
        icon={Heart}
        title="В избранном пока пусто"
        description="Нажмите на сердечко на карточке объекта, чтобы сохранить его и вернуться к нему позже."
        action={{ label: "Перейти в каталог", href: "/catalog" }}
      />
    );
  return (
    <>
      {!user && (
        <div className="mb-6 flex items-start gap-3 rounded-md border border-gold/30 bg-gold-soft/60 px-4 py-3 text-sm">
          <Info className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
          <p>
            Избранное сохранено только в этом браузере.{" "}
            <Link href="/login?next=/favorites" className="font-semibold text-forest underline-offset-2 hover:underline">
              Войдите
            </Link>
            , чтобы синхронизировать его с аккаунтом.
          </p>
        </div>
      )}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((p) => (
          <PropertyCard key={p.id} p={p} />
        ))}
      </div>
    </>
  );
}

