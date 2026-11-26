"use client";

import { ContactSection } from "@/components/home/contact-form";
import { AdvantagesSection, ProcessSection, TeamSection } from "@/components/home/sections";
import { Reveal } from "@/components/shared/motion";
import { SmartImage } from "@/components/shared/smart-image";
import { useSiteInfo } from "@/hooks/use-lookups";
import { formatNumber } from "@/lib/format";

const ABOUT_IMAGE = "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1600&q=80";
const ABOUT_IMAGE_2 = "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=80";

export default function AboutPage() {
  const { data: site } = useSiteInfo();
  return (
    <>
      <section className="container-page pb-16 pt-10 lg:pt-14">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <Reveal>
            <p className="eyebrow">О компании</p>
            <h1 className="display mt-4 text-[2.4rem] leading-[1.08] sm:text-[3.2rem]">Помогаем принимать спокойные решения о недвижимости</h1>
            <p className="mt-6 max-w-xl text-[16px] leading-[1.75] text-muted">
              EstateHub — агентство недвижимости в Бишкеке. Мы работаем с квартирами на вторичном рынке и в новостройках, частными домами, коммерческими помещениями и земельными участками. Каждый объект в каталоге проверен
              риелтором и прошёл модерацию.
            </p>
            <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-line pt-8">
              {[
                { v: site ? formatNumber(site.summary.total_deals) : "—", l: "сделок у команды" },
                { v: site ? String(site.summary.realtors) : "—", l: "риелторов в штате" },
                { v: site ? String(site.summary.districts) : "—", l: "районов города" },
              ].map((s) => (
                <div key={s.l}>
                  <dd className="display text-[2.2rem] leading-none">{s.v}</dd>
                  <dt className="mt-2 text-xs text-muted">{s.l}</dt>
                </div>
              ))}
            </dl>
          </Reveal>
          <Reveal delay={0.1} className="relative h-[440px] sm:h-[540px]">
            <div className="absolute inset-y-0 left-0 right-16 overflow-hidden rounded-md">
              <SmartImage src={ABOUT_IMAGE} alt="Офис агентства" priority sizes="(max-width: 1024px) 100vw, 50vw" />
            </div>
            <div className="absolute bottom-10 right-0 h-48 w-40 overflow-hidden rounded-md border-[6px] border-canvas shadow-lift sm:h-60 sm:w-52">
              <SmartImage src={ABOUT_IMAGE_2} alt="Интерьер квартиры" sizes="220px" />
            </div>
          </Reveal>
        </div>
      </section>
      <AdvantagesSection />
      <ProcessSection />
      <TeamSection />
      <ContactSection />
    </>
  );
}
