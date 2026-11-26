"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, BedDouble, Building, Eye, Images, MapPin, Maximize } from "lucide-react";
import { SmartImage } from "@/components/shared/smart-image";
import { FavoriteButton } from "@/components/property/favorite-button";
import { Badge } from "@/components/ui/misc";
import { PROPERTY_STATUS } from "@/lib/constants";
import { formatArea, formatPrice, roomsLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PropertyListItem } from "@/types";

export function StatusBadges({ p, className }: { p: PropertyListItem; className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      <Badge className="bg-white/95 text-ink backdrop-blur">{p.deal_type === "sale" ? "Продажа" : "Аренда"}</Badge>
      {p.status !== "published" && <Badge tone={PROPERTY_STATUS[p.status].tone}>{PROPERTY_STATUS[p.status].label}</Badge>}
      {p.is_featured && p.status === "published" && <Badge className="bg-ink/85 text-white">Рекомендуем</Badge>}
    </div>
  );
}

export function PropertyFacts({ p, className }: { p: PropertyListItem; className?: string }) {
  const facts = [
    p.rooms !== null && { icon: BedDouble, label: roomsLabel(p.rooms) },
    { icon: Maximize, label: formatArea(p.area_total) },
    p.floor !== null && { icon: Building, label: p.floors_total ? `${p.floor}/${p.floors_total} эт.` : `${p.floor} эт.` },
  ].filter(Boolean) as { icon: typeof BedDouble; label: string }[];
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-soft", className)}>
      {facts.map(({ icon: Icon, label }) => (
        <li key={label} className="flex items-center gap-1.5">
          <Icon className="size-[15px] text-gold" strokeWidth={1.7} aria-hidden />
          {label}
        </li>
      ))}
    </ul>
  );
}

/** Карточка объекта для сетки каталога. */
export function PropertyCard({ p, priority = false, className }: { p: PropertyListItem; priority?: boolean; className?: string }) {
  const price = formatPrice(p);
  const unavailable = ["sold", "rented"].includes(p.status);
  return (
    <motion.article
      layout="position"
      className={cn("group relative flex flex-col overflow-hidden rounded-md bg-surface shadow-soft transition-shadow duration-500 hover:shadow-lift", className)}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-sand">
        <SmartImage
          src={p.cover_url}
          alt={p.title}
          priority={priority}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className={cn("group-hover:scale-[1.04]", unavailable && "grayscale-[60%]")}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-ink/35 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
        <StatusBadges p={p} className="absolute left-3 top-3" />
        <FavoriteButton propertyId={p.id} className="absolute right-3 top-3" />
        {p.images_count > 1 && (
          <span className="absolute bottom-3 left-3 flex items-center gap-1 rounded-xs bg-ink/60 px-1.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
            <Images className="size-3" aria-hidden /> {p.images_count}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-[19px] font-bold tracking-tight text-ink">{price.main}</p>
          <span className="flex items-center gap-1 text-[11px] text-muted" title="Просмотры">
            <Eye className="size-3.5" aria-hidden /> {p.views_count}
          </span>
        </div>
        <p className="text-xs text-muted">{price.secondary}</p>
        <h3 className="mt-3 line-clamp-2 text-[15px] font-semibold leading-snug">
          <Link href={`/properties/${p.id}`} className="after:absolute after:inset-0 after:content-['']">
            {p.title}
          </Link>
        </h3>
        <p className="mt-1.5 flex items-start gap-1.5 text-[13px] text-muted">
          <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span className="line-clamp-1">
            {p.district.name} · {p.address.replace(/^Бишкек,\s*/, "")}
          </span>
        </p>
        <div className="mt-auto flex items-center justify-between border-t border-line pt-4 mt-5">
          <PropertyFacts p={p} />
          <ArrowUpRight className="size-4 shrink-0 text-muted transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-forest" aria-hidden />
        </div>
      </div>
    </motion.article>
  );
}

/** Горизонтальная карточка для режима «Список». */
export function PropertyRow({ p }: { p: PropertyListItem }) {
  const price = formatPrice(p);
  return (
    <article className="group relative grid overflow-hidden rounded-md bg-surface shadow-soft transition-shadow duration-500 hover:shadow-lift sm:grid-cols-[minmax(220px,320px)_1fr]">
      <div className="relative aspect-[4/3] overflow-hidden bg-sand sm:aspect-auto sm:min-h-[220px]">
        <SmartImage src={p.cover_url} alt={p.title} sizes="(max-width: 640px) 100vw, 320px" className="group-hover:scale-[1.04]" />
        <StatusBadges p={p} className="absolute left-3 top-3" />
      </div>
      <div className="flex flex-col p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">{p.type.name}</p>
            <h3 className="mt-1.5 text-lg font-semibold leading-snug">
              <Link href={`/properties/${p.id}`} className="after:absolute after:inset-0 after:content-['']">
                {p.title}
              </Link>
            </h3>
            <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-muted">
              <MapPin className="size-3.5 shrink-0" aria-hidden /> {p.district.name} · {p.address.replace(/^Бишкек,\s*/, "")}
            </p>
          </div>
          <FavoriteButton propertyId={p.id} variant="outline" className="relative z-10" />
        </div>
        <PropertyFacts p={p} className="mt-4" />
        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-5">
          <div>
            <p className="text-xl font-bold tracking-tight">{price.main}</p>
            <p className="text-xs text-muted">{price.secondary}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest">
            Подробнее <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
          </span>
        </div>
      </div>
    </article>
  );
}

export function PropertyCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-md bg-surface shadow-soft">
      <div className="skeleton aspect-[4/3] rounded-none" />
      <div className="space-y-3 p-5">
        <div className="skeleton h-5 w-1/2" />
        <div className="skeleton h-3 w-1/3" />
        <div className="skeleton h-4 w-5/6" />
        <div className="skeleton h-3 w-2/3" />
        <div className="skeleton mt-4 h-4 w-full" />
      </div>
    </div>
  );
}
