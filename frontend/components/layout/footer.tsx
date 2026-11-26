"use client";

import Link from "next/link";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { useDistricts, usePropertyTypes, useSiteInfo } from "@/hooks/use-lookups";

export function Footer() {
  const { data: site } = useSiteInfo();
  const { data: types } = usePropertyTypes();
  const { data: districts } = useDistricts();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-24 bg-ink text-white/75">
      <div className="container-page grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo light />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/60">
            Агентство недвижимости в Бишкеке. Продажа и аренда квартир, домов, офисов и коммерческих помещений с юридическим сопровождением.
          </p>
        </div>
        <div>
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-gold">Категории</p>
          <ul className="space-y-2.5 text-sm">
            {(types ?? []).map((t) => (
              <li key={t.id}>
                <Link href={`/catalog?type=${t.slug}`} className="link-underline transition hover:text-white">
                  {t.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-gold">Районы</p>
          <ul className="space-y-2.5 text-sm">
            {(districts ?? []).slice(0, 6).map((d) => (
              <li key={d.id}>
                <Link href={`/catalog?district=${d.slug}`} className="link-underline transition hover:text-white">
                  {d.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-gold">Контакты</p>
          <ul className="space-y-3.5 text-sm">
            {site?.address && (
              <li className="flex gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden /> {site.address}
              </li>
            )}
            {site?.phone && (
              <li className="flex gap-3">
                <Phone className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
                <a href={`tel:${site.phone.replace(/[^\d+]/g, "")}`} className="hover:text-white">
                  {site.phone}
                </a>
              </li>
            )}
            {site?.email && (
              <li className="flex gap-3">
                <Mail className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
                <a href={`mailto:${site.email}`} className="hover:text-white">
                  {site.email}
                </a>
              </li>
            )}
            {site?.working_hours && (
              <li className="flex gap-3">
                <Clock className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden /> {site.working_hours}
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-3 py-6 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} EstateHub. Курсовой проект «Веб-портал агентства недвижимости».</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/catalog" className="hover:text-white">
              Каталог
            </Link>
            <Link href="/realtors" className="hover:text-white">
              Риелторы
            </Link>
            <Link href="/about" className="hover:text-white">
              О компании
            </Link>
            <Link href="/about#contact" className="hover:text-white">
              Обратная связь
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
