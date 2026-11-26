"use client";

import { FavoritesList } from "@/components/property/favorites-list";
import { useFavorites } from "@/hooks/use-favorites";
import { pluralize } from "@/lib/utils";

export default function FavoritesPage() {
  const { count } = useFavorites();
  return (
    <div className="container-page pb-10 pt-8 lg:pt-12">
      <div className="mb-10 border-b border-line pb-8">
        <p className="eyebrow">Сохранённые объекты</p>
        <h1 className="display mt-3 text-[2.3rem] leading-tight sm:text-[3rem]">Избранное</h1>
        <p className="mt-2 text-[15px] text-muted">
          {count} {pluralize(count, ["объект", "объекта", "объектов"])}
        </p>
      </div>
      <FavoritesList />
    </div>
  );
}
