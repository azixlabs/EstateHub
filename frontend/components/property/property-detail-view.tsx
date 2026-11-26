"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  BedDouble,
  Building,
  CalendarCheck,
  CalendarRange,
  Check,
  Eye,
  Hammer,
  Heart,
  Layers,
  Mail,
  MapPin,
  Maximize,
  MessageCircle,
  Pencil,
  Phone,
  Ruler,
  Sofa,
  Star,
} from "lucide-react";
import { PropertyGallery } from "@/components/property/gallery";
import { PropertyCard } from "@/components/property/property-card";
import { FavoriteButton } from "@/components/property/favorite-button";
import { PropertyMap } from "@/components/property/property-map";
import { ShareButton } from "@/components/property/share-button";
import { ViewingRequestDialog } from "@/components/property/viewing-request-dialog";
import { Reveal } from "@/components/shared/motion";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Avatar, Badge, Skeleton } from "@/components/ui/misc";
import { errorMessage, errorStatus } from "@/lib/api";
import { BUILDING_TYPE, PROPERTY_STATUS, RENOVATION } from "@/lib/constants";
import { formatArea, formatDate, formatPrice } from "@/lib/format";
import { pluralize } from "@/lib/utils";
import { propertyService } from "@/services";
import type { PropertyDetail } from "@/types";

function DetailSkeleton() {
  return (
    <div className="container-page pt-8">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="mt-6 h-10 w-2/3" />
      <Skeleton className="mt-8 h-[420px] w-full rounded-md" />
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
        <Skeleton className="h-80 w-full rounded-md" />
      </div>
    </div>
  );
}

function BookButton({ p, className, size = "lg" }: { p: PropertyDetail; className?: string; size?: "lg" | "md" }) {
  if (!p.is_bookable) {
    return (
      <Button size={size} className={className} disabled>
        {PROPERTY_STATUS[p.status].label} — запись недоступна
      </Button>
    );
  }
  return (
    <ViewingRequestDialog
      propertyId={p.id}
      propertyTitle={p.title}
      trigger={
        <Button size={size} className={className}>
          <CalendarCheck /> Записаться на просмотр
        </Button>
      }
    />
  );
}

export function PropertyDetailView({ id }: { id: number }) {
  const { data: p, isLoading, error, refetch } = useQuery({
    queryKey: ["property", id],
    queryFn: () => propertyService.get(id),
    enabled: Number.isFinite(id) && id > 0,
  });
  const { data: similar } = useQuery({ queryKey: ["property", id, "similar"], queryFn: () => propertyService.similar(id), enabled: !!p });

  if (!Number.isFinite(id) || id <= 0 || errorStatus(error) === 404) notFound();
  if (isLoading) return <DetailSkeleton />;
  if (error || !p) {
    return (
      <div className="container-page py-20">
        <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />
      </div>
    );
  }

  const price = formatPrice(p);
  const perMeter = p.deal_type === "sale" ? Math.round(p.price_kgs / p.area_total) : null;

  const specs = [
    { icon: Maximize, label: "Общая площадь", value: formatArea(p.area_total) },
    p.area_living && { icon: Ruler, label: "Жилая площадь", value: formatArea(p.area_living) },
    p.rooms !== null && { icon: BedDouble, label: "Комнат", value: p.rooms === 0 ? "Студия" : String(p.rooms) },
    p.floor !== null && { icon: Layers, label: "Этаж", value: p.floors_total ? `${p.floor} из ${p.floors_total}` : String(p.floor) },
    p.floor === null && p.floors_total && { icon: Layers, label: "Этажность", value: `${p.floors_total} ${pluralize(p.floors_total, ["этаж", "этажа", "этажей"])}` },
    p.building_type && { icon: Building, label: "Тип здания", value: BUILDING_TYPE[p.building_type] },
    p.year_built && { icon: CalendarRange, label: "Год постройки", value: String(p.year_built) },
    { icon: Hammer, label: "Ремонт", value: RENOVATION[p.renovation] },
    { icon: Sofa, label: "Мебель", value: p.furnished ? "Есть" : "Нет" },
  ].filter(Boolean) as { icon: typeof Maximize; label: string; value: string }[];

  return (
    <div className="pb-28 lg:pb-10">
      <div className="container-page pt-6 lg:pt-10">
        <nav aria-label="Хлебные крошки" className="flex items-center gap-2 text-[13px] text-muted">
          <Link href="/catalog" className="inline-flex items-center gap-1.5 hover:text-ink">
            <ArrowLeft className="size-3.5" aria-hidden /> Каталог
          </Link>
          <span aria-hidden>/</span>
          <Link href={`/catalog?type=${p.type.slug}`} className="hover:text-ink">
            {p.type.name}
          </Link>
          <span aria-hidden>/</span>
          <Link href={`/catalog?district=${p.district.slug}`} className="hover:text-ink">
            {p.district.name}
          </Link>
        </nav>

        {p.can_manage && p.status !== "published" && (
          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-md border border-info/20 bg-info-soft px-4 py-3 text-sm">
            <Badge tone={PROPERTY_STATUS[p.status].tone}>{PROPERTY_STATUS[p.status].label}</Badge>
            <span className="text-ink-soft">Предпросмотр: объявление {p.status === "moderation" ? "ожидает модерации" : "не опубликовано"} и не видно посетителям.</span>
            {p.moderation_comment && <span className="w-full text-danger">Комментарий модератора: {p.moderation_comment}</span>}
          </div>
        )}

        <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="neutral">{p.deal_type === "sale" ? "Продажа" : "Аренда"}</Badge>
              <Badge tone={PROPERTY_STATUS[p.status].tone} dot>
                {PROPERTY_STATUS[p.status].label}
              </Badge>
              <span className="text-xs text-muted">ID {p.id}</span>
            </div>
            <h1 className="display mt-4 text-[2rem] leading-[1.12] sm:text-[2.6rem]">{p.title}</h1>
            <p className="mt-3 flex items-start gap-2 text-[15px] text-muted">
              <MapPin className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden /> {p.address} · {p.district.name}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <FavoriteButton propertyId={p.id} variant="outline" withLabel />
            <ShareButton title={p.title} />
            {p.can_manage && (
              <Button asChild variant="outline">
                <Link href={`/realtor/properties/${p.id}/edit`}>
                  <Pencil /> Редактировать
                </Link>
              </Button>
            )}
          </div>
        </div>

        <div className="mt-8">
          <PropertyGallery images={p.images} title={p.title} />
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_380px] lg:gap-14">
          <div className="min-w-0">
            <Reveal>
              <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md bg-line sm:grid-cols-3">
                {specs.map((s) => (
                  <div key={s.label} className="flex items-start gap-3 bg-surface p-4 sm:p-5">
                    <s.icon className="mt-0.5 size-5 shrink-0 text-gold" strokeWidth={1.6} aria-hidden />
                    <div>
                      <dt className="text-xs text-muted">{s.label}</dt>
                      <dd className="mt-0.5 font-semibold">{s.value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </Reveal>

            <section className="mt-12" aria-labelledby="desc-title">
              <h2 id="desc-title" className="text-2xl font-semibold">
                Описание
              </h2>
              <div className="mt-4 space-y-4 text-[15.5px] leading-[1.75] text-ink-soft">
                {p.description.split(/\n{2,}/).map((para, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {para}
                  </p>
                ))}
              </div>
              <p className="mt-6 flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="size-3.5" aria-hidden /> {p.views_count} {pluralize(p.views_count, ["просмотр", "просмотра", "просмотров"])}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Heart className="size-3.5" aria-hidden /> в избранном у {p.favorites_count}
                </span>
                <span>Опубликовано {formatDate(p.published_at ?? p.created_at)}</span>
              </p>
            </section>

            {p.amenities.length > 0 && (
              <section className="mt-12" aria-labelledby="amen-title">
                <h2 id="amen-title" className="text-2xl font-semibold">
                  Удобства
                </h2>
                <ul className="mt-5 grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
                  {p.amenities.map((a) => (
                    <li key={a.id} className="flex items-center gap-3 text-[15px]">
                      <span className="grid size-7 place-items-center rounded-full bg-forest-soft text-forest">
                        <Check className="size-3.5" strokeWidth={2.5} aria-hidden />
                      </span>
                      {a.name}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {p.latitude && p.longitude && (
              <section className="mt-12" aria-labelledby="loc-title">
                <h2 id="loc-title" className="text-2xl font-semibold">
                  Расположение
                </h2>
                <p className="mt-2 text-sm text-muted">{p.address}</p>
                <div className="mt-5 overflow-hidden rounded-md border border-line">
                  <PropertyMap single points={[{ id: p.id, lat: p.latitude, lng: p.longitude, label: "" }]} center={[p.latitude, p.longitude]} zoom={15} className="h-[360px] w-full" />
                </div>
              </section>
            )}
          </div>

          <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-md bg-surface p-6 shadow-soft">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">{p.deal_type === "sale" ? "Стоимость" : "Аренда в месяц"}</p>
              <p className="mt-2 text-[2rem] font-bold leading-none tracking-tight">{price.main}</p>
              <p className="mt-2 text-sm text-muted">{price.secondary}</p>
              {perMeter && <p className="mt-1 text-xs text-muted">≈ {perMeter.toLocaleString("ru-RU")} сом за м²</p>}
              <BookButton p={p} className="mt-6 w-full" />
            </div>

            {p.realtor && (
              <div className="rounded-md bg-surface p-6 shadow-soft">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Ответственный риелтор</p>
                <Link href={`/realtors/${p.realtor.id}`} className="group mt-4 flex items-center gap-4">
                  <Avatar src={p.realtor.avatar_url} name={p.realtor.name} className="size-14 text-base" />
                  <div>
                    <p className="font-semibold group-hover:text-forest">{p.realtor.name}</p>
                    <p className="text-sm text-muted">{p.realtor.position}</p>
                    {p.realtor.rating && (
                      <p className="mt-1 flex items-center gap-1 text-xs font-semibold">
                        <Star className="size-3.5 fill-gold text-gold" aria-hidden /> {p.realtor.rating.toFixed(1)}
                        <span className="font-normal text-muted">· {p.realtor.deals_count} сделок</span>
                      </p>
                    )}
                  </div>
                </Link>
                <div className="mt-5 space-y-2">
                  {p.realtor.phone && (
                    <Button asChild variant="outline" className="w-full justify-start">
                      <a href={`tel:${p.realtor.phone.replace(/[^\d+]/g, "")}`}>
                        <Phone /> {p.realtor.phone}
                      </a>
                    </Button>
                  )}
                  {p.realtor.whatsapp && (
                    <Button asChild variant="outline" className="w-full justify-start">
                      <a href={`https://wa.me/${p.realtor.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">
                        <MessageCircle /> Написать в WhatsApp
                      </a>
                    </Button>
                  )}
                  {p.realtor.email && (
                    <Button asChild variant="ghost" className="w-full justify-start">
                      <a href={`mailto:${p.realtor.email}?subject=${encodeURIComponent(`EstateHub: ${p.title}`)}`}>
                        <Mail /> {p.realtor.email}
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>

      {similar && similar.length > 0 && (
        <section className="container-page mt-20" aria-labelledby="similar-title">
          <h2 id="similar-title" className="display text-[2rem]">
            Похожие объекты
          </h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((s) => (
              <PropertyCard key={s.id} p={s} />
            ))}
          </div>
        </section>
      )}

      {/* Мобильная панель с ценой и записью */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-bold leading-tight">{price.main}</p>
            <p className="truncate text-xs text-muted">{price.secondary}</p>
          </div>
          <BookButton p={p} size="md" className="shrink-0" />
        </div>
      </div>
    </div>
  );
}
