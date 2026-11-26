"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ArrowUpRight, Briefcase, Building, Building2, Home, Scale, ShieldCheck, Store, Trees, Handshake, Search, KeyRound, FileSignature, Star, Quote } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { SectionHeading } from "@/components/shared/section-heading";
import { Reveal, Stagger, StaggerItem } from "@/components/shared/motion";
import { SmartImage } from "@/components/shared/smart-image";
import { ErrorState } from "@/components/shared/states";
import { PropertyCard, PropertyCardSkeleton } from "@/components/property/property-card";
import { PropertyMap } from "@/components/property/property-map";
import { Button } from "@/components/ui/button";
import { Avatar, Skeleton } from "@/components/ui/misc";
import { useDistricts, usePropertyTypes } from "@/hooks/use-lookups";
import { errorMessage } from "@/lib/api";
import { formatPrice, formatCompactKgs } from "@/lib/format";
import { cn, pluralize } from "@/lib/utils";
import { lookupService, propertyService, realtorService } from "@/services";

const TYPE_ICONS: Record<string, LucideIcon> = {
  apartments: Building2,
  houses: Home,
  "new-buildings": Building,
  commercial: Store,
  land: Trees,
  offices: Briefcase,
};

// ------------------------------------------------------------------ Категории
export function CategoriesSection() {
  const { data, isLoading } = usePropertyTypes();
  return (
    <section className="container-page py-16 lg:py-24" aria-labelledby="cat-title">
      <SectionHeading eyebrow="Популярные категории" title={<span id="cat-title">Что вы ищете?</span>} description="От студии для первой самостоятельной жизни до участка под собственный дом." />
      <Stagger className="mt-12 grid auto-rows-[180px] grid-cols-2 gap-3 sm:gap-4 lg:auto-rows-[210px] lg:grid-cols-4">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className={cn("h-full rounded-md", i === 0 && "col-span-2 row-span-2")} />)
          : data?.map((t, i) => {
              const Icon = TYPE_ICONS[t.slug] ?? Building2;
              const big = i === 0;
              const wide = i === 3;
              return (
                <StaggerItem key={t.id} className={cn(big && "col-span-2 row-span-2", wide && "col-span-2")}>
                  <Link href={`/catalog?type=${t.slug}`} className="group relative flex h-full overflow-hidden rounded-md bg-ink">
                    <SmartImage src={t.image_url} alt={t.name} sizes={big ? "50vw" : "25vw"} className="opacity-80 group-hover:scale-[1.05]" />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" />
                    <div className="relative mt-auto flex w-full items-end justify-between gap-3 p-4 sm:p-5">
                      <div>
                        <Icon className="mb-2 size-5 text-gold" strokeWidth={1.6} aria-hidden />
                        <p className={cn("font-semibold text-white", big ? "text-2xl" : "text-[15px] sm:text-lg")}>{t.name}</p>
                        <p className="mt-0.5 text-xs text-white/70">
                          {t.properties_count} {pluralize(t.properties_count, ["объект", "объекта", "объектов"])}
                        </p>
                      </div>
                      <span className="grid size-9 shrink-0 place-items-center rounded-full border border-white/30 text-white transition group-hover:border-gold group-hover:bg-gold group-hover:text-ink">
                        <ArrowUpRight className="size-4" aria-hidden />
                      </span>
                    </div>
                  </Link>
                </StaggerItem>
              );
            })}
      </Stagger>
    </section>
  );
}

// ------------------------------------------------------------------ Рекомендуемые объекты
export function FeaturedSection() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["properties", "featured"],
    queryFn: async () => {
      const featured = await propertyService.list({ featured: 1, per_page: 6, sort: "popular" });
      if (featured.data.length >= 4) return featured.data;
      const latest = await propertyService.list({ per_page: 6, available: 1 });
      return [...featured.data, ...latest.data.filter((p) => !featured.data.some((f) => f.id === p.id))].slice(0, 6);
    },
  });

  const [lead, ...others] = data ?? [];

  return (
    <section className="bg-sand/60 py-16 lg:py-24" aria-labelledby="featured-title">
      <div className="container-page">
        <SectionHeading
          eyebrow="Рекомендуемые объекты"
          title={<span id="featured-title">Актуальные предложения</span>}
          action={
            <Button asChild variant="outline">
              <Link href="/catalog">
                Весь каталог <ArrowRight />
              </Link>
            </Button>
          }
        />
        {error ? (
          <ErrorState className="mt-10" message={errorMessage(error)} onRetry={() => refetch()} />
        ) : isLoading ? (
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <PropertyCardSkeleton key={i} />
            ))}
          </div>
        ) : lead ? (
          <div className="mt-12 grid gap-5 lg:grid-cols-[1.25fr_1fr]">
            <Reveal>
              <Link href={`/properties/${lead.id}`} className="group relative flex h-full min-h-[460px] overflow-hidden rounded-md bg-ink">
                <SmartImage src={lead.cover_url} alt={lead.title} priority sizes="(max-width: 1024px) 100vw, 55vw" className="group-hover:scale-[1.03]" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/25 to-transparent" />
                <div className="relative mt-auto p-6 text-white sm:p-8">
                  <span className="eyebrow !text-gold">Выбор агентства · {lead.district.name}</span>
                  <h3 className="display mt-3 max-w-lg text-[1.9rem] leading-tight sm:text-[2.3rem]">{lead.title}</h3>
                  <div className="mt-5 flex flex-wrap items-end gap-x-8 gap-y-3">
                    <div>
                      <p className="text-2xl font-bold">{formatPrice(lead).main}</p>
                      <p className="text-sm text-white/65">{formatPrice(lead).secondary}</p>
                    </div>
                    <p className="text-sm text-white/80">
                      {lead.area_total} м² {lead.rooms ? `· ${lead.rooms} комн.` : ""} {lead.floor ? `· ${lead.floor}/${lead.floors_total} эт.` : ""}
                    </p>
                  </div>
                </div>
              </Link>
            </Reveal>
            <Stagger className="grid gap-5 sm:grid-cols-2">
              {others.slice(0, 4).map((p) => (
                <StaggerItem key={p.id}>
                  <PropertyCard p={p} className="h-full" />
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        ) : null}
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ Районы
const FEATURED_DISTRICTS = ["center", "asanbai", "jal", "alamedin", "south", "philharmonic"];

export function DistrictsSection() {
  const { data, isLoading } = useDistricts();
  const list = (data ?? []).filter((d) => FEATURED_DISTRICTS.includes(d.slug));
  return (
    <section className="container-page py-16 lg:py-24" aria-labelledby="districts-title">
      <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading
            eyebrow="Популярные районы"
            title={<span id="districts-title">Бишкек, который вам подходит</span>}
            description="У каждого района свой характер: деловой центр, тихие предгорья, новые жилые массивы. Риелторы EstateHub помогут выбрать район под ваш ритм жизни."
          />
          <Button asChild className="mt-8" variant="forest">
            <Link href="/catalog">
              Смотреть все объекты <ArrowRight />
            </Link>
          </Button>
        </div>
        <Stagger className="grid gap-4 sm:grid-cols-2">
          {isLoading
            ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-56 rounded-md" />)
            : list.map((d, i) => (
                <StaggerItem key={d.id} className={cn(i % 2 === 1 && "sm:translate-y-10")}>
                  <Link href={`/catalog?district=${d.slug}`} className="group block">
                    <div className="relative h-56 overflow-hidden rounded-md">
                      <SmartImage src={d.image_url} alt={d.name} sizes="(max-width: 640px) 100vw, 30vw" className="group-hover:scale-[1.05]" />
                      <span className="absolute left-3 top-3 rounded-xs bg-white/92 px-2 py-1 text-[11px] font-semibold">
                        {d.properties_count} {pluralize(d.properties_count, ["объект", "объекта", "объектов"])}
                      </span>
                    </div>
                    <div className="mt-3 flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-semibold">{d.name}</h3>
                        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">{d.description}</p>
                      </div>
                      <ArrowUpRight className="mt-1 size-5 shrink-0 text-muted transition group-hover:text-forest" aria-hidden />
                    </div>
                  </Link>
                </StaggerItem>
              ))}
        </Stagger>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ Преимущества
const ADVANTAGES = [
  { icon: ShieldCheck, title: "Юридическая проверка", text: "Проверяем правоустанавливающие документы, обременения и историю объекта до подписания договора." },
  { icon: Scale, title: "Честная оценка", text: "Рекомендуем цену на основе реальных сделок в районе, а не ожиданий продавца." },
  { icon: Handshake, title: "Сопровождение под ключ", text: "Ведём сделку от первого показа до регистрации права собственности и передачи ключей." },
  { icon: KeyRound, title: "Проверенные объекты", text: "Каждое объявление проходит модерацию: фотографии, площадь и цена соответствуют действительности." },
];

export function AdvantagesSection() {
  return (
    <section className="bg-ink py-20 text-white lg:py-28" aria-labelledby="adv-title">
      <div className="container-page grid gap-14 lg:grid-cols-[1fr_1.3fr]">
        <Reveal>
          <p className="eyebrow">Почему EstateHub</p>
          <h2 id="adv-title" className="display mt-4 text-[2.2rem] leading-[1.1] sm:text-[2.8rem]">
            Недвижимость — это решение на годы. Мы относимся к нему так же серьёзно, как вы.
          </h2>
        </Reveal>
        <div className="grid gap-px overflow-hidden rounded-md bg-white/10 sm:grid-cols-2">
          {ADVANTAGES.map((a, i) => (
            <Reveal key={a.title} delay={i * 0.08} className="bg-ink p-7 sm:p-8">
              <div className="flex items-center justify-between">
                <a.icon className="size-6 text-gold" strokeWidth={1.5} aria-hidden />
                <span className="font-display text-sm text-white/30">0{i + 1}</span>
              </div>
              <h3 className="mt-8 text-lg font-semibold">{a.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/60">{a.text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ Как проходит сделка
const STEPS = [
  { icon: Search, title: "Подбор", text: "Выбираете объекты в каталоге или получаете подборку от риелтора под ваш бюджет." },
  { icon: Home, title: "Просмотр", text: "Записываетесь онлайн, риелтор подтверждает время и встречает вас на объекте." },
  { icon: FileSignature, title: "Договор", text: "Согласовываем условия, проверяем документы и готовим договор задатка." },
  { icon: KeyRound, title: "Ключи", text: "Проводим расчёт и регистрацию сделки, вы получаете ключи от нового дома." },
];

export function ProcessSection() {
  return (
    <section className="container-page py-16 lg:py-24" aria-labelledby="process-title">
      <SectionHeading align="center" eyebrow="Как проходит покупка или аренда" title={<span id="process-title">Четыре понятных шага</span>} />
      <ol className="relative mt-14 grid gap-10 md:grid-cols-4 md:gap-6">
        <span aria-hidden className="absolute left-0 right-0 top-7 hidden h-px bg-gradient-to-r from-transparent via-gold/60 to-transparent md:block" />
        {STEPS.map((s, i) => (
          <Reveal key={s.title} delay={i * 0.1}>
            <li className="relative flex flex-col items-center text-center">
              <span className="relative grid size-14 place-items-center rounded-full border border-gold/50 bg-canvas text-forest">
                <s.icon className="size-5" strokeWidth={1.6} aria-hidden />
                <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-ink text-[10px] font-bold text-white">{i + 1}</span>
              </span>
              <h3 className="mt-5 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 max-w-60 text-sm leading-relaxed text-muted">{s.text}</p>
            </li>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}

// ------------------------------------------------------------------ Команда
export function TeamSection() {
  const { data, isLoading } = useQuery({ queryKey: ["realtors"], queryFn: () => realtorService.list() });
  return (
    <section className="bg-surface py-16 lg:py-24" aria-labelledby="team-title">
      <div className="container-page">
        <SectionHeading
          eyebrow="Команда риелторов"
          title={<span id="team-title">Люди, которые знают город</span>}
          action={
            <Button asChild variant="outline">
              <Link href="/realtors">
                Все риелторы <ArrowRight />
              </Link>
            </Button>
          }
        />
        <Stagger className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="aspect-[3/4] rounded-md" />)
            : data?.slice(0, 4).map((r, i) => (
                <StaggerItem key={r.id} className={cn(i % 2 === 1 && "lg:mt-12")}>
                  <Link href={`/realtors/${r.id}`} className="group block">
                    <div className="relative aspect-[3/4] overflow-hidden rounded-md bg-sand">
                      <SmartImage src={r.avatar_url} alt={r.name} sizes="(max-width: 1024px) 50vw, 25vw" className="grayscale-[30%] group-hover:scale-[1.04] group-hover:grayscale-0" />
                    </div>
                    <p className="mt-4 font-semibold">{r.name}</p>
                    <p className="text-sm text-muted">{r.position}</p>
                    <p className="mt-1 text-xs text-gold">
                      {r.experience_years} {pluralize(r.experience_years, ["год", "года", "лет"])} опыта · {r.deals_count} сделок
                    </p>
                  </Link>
                </StaggerItem>
              ))}
        </Stagger>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ Карта
export function MapSection() {
  const { data, isLoading } = useQuery({ queryKey: ["properties", "map", "home"], queryFn: () => propertyService.map({ available: 1 }) });
  const points = (data ?? []).filter((p) => p.latitude && p.longitude).map((p) => ({ id: p.id, lat: p.latitude!, lng: p.longitude!, label: p.currency === "USD" ? `$${Math.round(p.price / 1000)}k` : formatCompactKgs(p.price_kgs), property: p }));
  return (
    <section className="container-page py-16 lg:py-24" aria-labelledby="map-title">
      <SectionHeading
        eyebrow="Интерактивная карта"
        title={<span id="map-title">Объекты на карте города</span>}
        description="Нажмите на метку, чтобы увидеть фотографию и стоимость. Зелёные метки — продажа, золотые — аренда."
        action={
          <Button asChild variant="outline">
            <Link href="/catalog?view=map">Открыть карту каталога</Link>
          </Button>
        }
      />
      <Reveal className="mt-10 overflow-hidden rounded-md border border-line shadow-soft">
        {isLoading ? <Skeleton className="h-[460px] rounded-none" /> : <PropertyMap points={points} className="h-[460px] w-full" />}
      </Reveal>
    </section>
  );
}

// ------------------------------------------------------------------ Отзывы
export function TestimonialsSection() {
  const { data, isLoading } = useQuery({ queryKey: ["reviews"], queryFn: lookupService.reviews });
  if (!isLoading && !data?.length) return null;
  return (
    <section className="bg-sand/60 py-16 lg:py-24" aria-labelledby="reviews-title">
      <div className="container-page">
        <SectionHeading eyebrow="Отзывы клиентов" title={<span id="reviews-title">Что говорят о нас</span>} />
        <p className="mt-3 inline-flex items-center gap-2 rounded-xs bg-gold-soft px-2.5 py-1 text-xs font-medium text-[#86683f]">
          Демонстрационные отзывы — созданы для курсового проекта
        </p>
        <div className="scrollbar-none -mx-4 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
          {isLoading
            ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-60 min-w-[85%] rounded-md sm:min-w-0" />)
            : data?.slice(0, 6).map((r, i) => (
                <Reveal key={r.id} delay={(i % 3) * 0.08} className={cn("min-w-[85%] snap-start sm:min-w-0", i === 0 && "lg:row-span-2")}>
                  <figure className={cn("flex h-full flex-col rounded-md bg-surface p-6 shadow-soft", i === 0 && "lg:bg-forest lg:text-white")}>
                    <Quote className={cn("size-7", i === 0 ? "text-gold" : "text-gold/70")} aria-hidden />
                    <div className="mt-4 flex gap-0.5" aria-label={`Оценка ${r.rating} из 5`}>
                      {Array.from({ length: 5 }).map((_, s) => (
                        <Star key={s} className={cn("size-3.5", s < r.rating ? "fill-gold text-gold" : "text-sand-deep")} aria-hidden />
                      ))}
                    </div>
                    <blockquote className={cn("mt-4 flex-1 leading-relaxed", i === 0 ? "text-[17px] lg:text-xl lg:font-display" : "text-[15px] text-ink-soft")}>«{r.text}»</blockquote>
                    <figcaption className="mt-6 flex items-center gap-3">
                      <Avatar name={r.author_name} className="size-9 text-xs" />
                      <div>
                        <p className="text-sm font-semibold">{r.author_name}</p>
                        <p className={cn("text-xs", i === 0 ? "text-white/65 lg:text-white/65" : "text-muted")}>
                          {r.author_role}
                          {r.realtor ? ` · риелтор ${r.realtor.name}` : ""}
                        </p>
                      </div>
                    </figcaption>
                  </figure>
                </Reveal>
              ))}
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ CTA
export function CtaSection() {
  return (
    <section className="container-page py-16 lg:py-20">
      <Reveal className="relative overflow-hidden rounded-md bg-forest px-6 py-14 text-white sm:px-12 lg:py-20">
        <div aria-hidden className="absolute -right-24 -top-24 size-80 rounded-full border border-white/10" />
        <div aria-hidden className="absolute -right-8 -top-8 size-48 rounded-full border border-gold/30" />
        <div className="relative grid items-center gap-8 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="eyebrow !text-gold">Продаёте или сдаёте недвижимость?</p>
            <h2 className="display mt-4 text-[2rem] leading-tight sm:text-[2.6rem]">Разместим объект, подготовим фотографии и найдём покупателя</h2>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
            <Button asChild variant="gold" size="lg">
              <Link href="/about#contact">Оставить заявку</Link>
            </Button>
            <Button asChild variant="light" size="lg" className="bg-transparent text-white ring-1 ring-white/30 hover:bg-white/10">
              <Link href="/realtors">Выбрать риелтора</Link>
            </Button>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
