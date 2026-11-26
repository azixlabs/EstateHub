"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Briefcase, Globe2, Mail, MessageCircle, Phone, Send, Star } from "lucide-react";
import { PropertyCard } from "@/components/property/property-card";
import { SmartImage } from "@/components/shared/smart-image";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/misc";
import { errorMessage, errorStatus } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { cn, pluralize } from "@/lib/utils";
import { realtorService } from "@/services";
import { Building2 } from "lucide-react";

export default function RealtorPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["realtor", id], queryFn: () => realtorService.get(id), enabled: id > 0 });

  if (!(id > 0) || errorStatus(error) === 404) notFound();
  if (isLoading)
    return (
      <div className="container-page grid gap-10 pt-12 lg:grid-cols-[360px_1fr]">
        <Skeleton className="aspect-[3/4] rounded-md" />
        <div className="space-y-4">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  if (error || !data)
    return (
      <div className="container-page py-20">
        <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />
      </div>
    );

  const { realtor: r, properties, reviews } = data;

  return (
    <div className="container-page pb-10 pt-8 lg:pt-12">
      <Link href="/realtors" className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
        <ArrowLeft className="size-3.5" aria-hidden /> Все риелторы
      </Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-[360px_1fr] lg:gap-16">
        <div className="relative aspect-[3/4] overflow-hidden rounded-md bg-sand lg:sticky lg:top-24 lg:self-start">
          <SmartImage src={r.avatar_url} alt={r.name} priority sizes="(max-width: 1024px) 100vw, 360px" />
        </div>
        <div>
          <p className="eyebrow">{r.position}</p>
          <h1 className="display mt-3 text-[2.4rem] leading-tight sm:text-[3rem]">{r.name}</h1>
          <div className="mt-6 grid grid-cols-3 gap-px overflow-hidden rounded-md bg-line">
            {[
              { v: r.experience_years, l: pluralize(r.experience_years, ["год опыта", "года опыта", "лет опыта"]) },
              { v: r.deals_count, l: "закрытых сделок" },
              { v: r.rating ? r.rating.toFixed(1) : "—", l: `рейтинг · ${r.reviews_count} отз.` },
            ].map((s) => (
              <div key={s.l} className="bg-surface p-4 sm:p-5">
                <p className="display text-[1.8rem] leading-none">{s.v}</p>
                <p className="mt-1.5 text-xs text-muted">{s.l}</p>
              </div>
            ))}
          </div>
          {r.bio && <p className="mt-8 max-w-2xl text-[16px] leading-[1.75] text-ink-soft">{r.bio}</p>}
          <dl className="mt-8 grid gap-4 text-sm sm:grid-cols-2">
            {r.specialization && (
              <div className="flex gap-3">
                <Briefcase className="mt-0.5 size-4 text-gold" aria-hidden />
                <div>
                  <dt className="text-xs text-muted">Специализация</dt>
                  <dd className="font-medium">{r.specialization}</dd>
                </div>
              </div>
            )}
            {r.languages && (
              <div className="flex gap-3">
                <Globe2 className="mt-0.5 size-4 text-gold" aria-hidden />
                <div>
                  <dt className="text-xs text-muted">Языки</dt>
                  <dd className="font-medium">{r.languages}</dd>
                </div>
              </div>
            )}
          </dl>
          <div className="mt-8 flex flex-wrap gap-2">
            {r.phone && (
              <Button asChild>
                <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`}>
                  <Phone /> {r.phone}
                </a>
              </Button>
            )}
            {r.whatsapp && (
              <Button asChild variant="outline">
                <a href={`https://wa.me/${r.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">
                  <MessageCircle /> WhatsApp
                </a>
              </Button>
            )}
            {r.telegram && (
              <Button asChild variant="outline">
                <a href={`https://t.me/${r.telegram.replace("@", "")}`} target="_blank" rel="noopener noreferrer">
                  <Send /> Telegram
                </a>
              </Button>
            )}
            {r.email && (
              <Button asChild variant="ghost">
                <a href={`mailto:${r.email}`}>
                  <Mail /> {r.email}
                </a>
              </Button>
            )}
          </div>

          <section className="mt-16" aria-labelledby="r-props">
            <h2 id="r-props" className="text-2xl font-semibold">
              Объекты риелтора <span className="text-muted">{properties.length}</span>
            </h2>
            {properties.length ? (
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                {properties.map((p) => (
                  <PropertyCard key={p.id} p={p} />
                ))}
              </div>
            ) : (
              <EmptyState className="mt-6" icon={Building2} title="Нет активных объявлений" description="Свяжитесь с риелтором — он подберёт варианты под ваш запрос." />
            )}
          </section>

          {reviews.length > 0 && (
            <section className="mt-16" aria-labelledby="r-reviews">
              <h2 id="r-reviews" className="text-2xl font-semibold">
                Отзывы клиентов
              </h2>
              <div className="mt-6 space-y-4">
                {reviews.map((rv) => (
                  <figure key={rv.id} className="rounded-md bg-surface p-6 shadow-soft">
                    <div className="flex items-center justify-between gap-3">
                      <figcaption className="font-semibold">
                        {rv.author_name} <span className="text-sm font-normal text-muted">· {rv.author_role}</span>
                      </figcaption>
                      <div className="flex" aria-label={`Оценка ${rv.rating} из 5`}>
                        {Array.from({ length: 5 }).map((_, s) => (
                          <Star key={s} className={cn("size-3.5", s < rv.rating ? "fill-gold text-gold" : "text-sand-deep")} aria-hidden />
                        ))}
                      </div>
                    </div>
                    <blockquote className="mt-3 text-[15px] leading-relaxed text-ink-soft">{rv.text}</blockquote>
                    <p className="mt-3 text-xs text-muted">
                      {formatDate(rv.created_at)}
                      {rv.is_demo && " · демонстрационный отзыв"}
                    </p>
                  </figure>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
