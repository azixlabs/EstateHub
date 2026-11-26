"use client";

import { motion, useReducedMotion } from "framer-motion";
import { QuickSearch } from "@/components/home/quick-search";
import { SmartImage } from "@/components/shared/smart-image";
import { useSiteInfo } from "@/hooks/use-lookups";
import { formatNumber } from "@/lib/format";

const HERO_MAIN = "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1800&q=80";
const HERO_INSET = "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=80";

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero() {
  const { data: site } = useSiteInfo();
  const reduce = useReducedMotion();
  const words = ["Найдите", "место,", "которое", "станет", "вашим", "домом"];

  return (
    <section className="relative overflow-hidden pb-16 pt-6 sm:pt-10 lg:pb-24">
      <div className="container-page grid items-center gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
        <div className="relative z-10">
          <motion.p className="eyebrow" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }}>
            Агентство недвижимости · Бишкек
          </motion.p>
          <h1 className="display mt-5 text-[2.6rem] leading-[1.04] sm:text-[3.4rem] lg:text-[4.1rem]">
            {words.map((w, i) => (
              <motion.span
                key={i}
                className={i >= 4 ? "inline-block italic text-forest" : "inline-block"}
                initial={reduce ? false : { opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.1 + i * 0.07, ease }}
              >
                {w}&nbsp;
              </motion.span>
            ))}
          </h1>
          <motion.p
            className="mt-6 max-w-md text-[17px] leading-relaxed text-muted"
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.55, ease }}
          >
            Квартиры, дома и коммерческая недвижимость в лучших районах Бишкека.
          </motion.p>

          <motion.div initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.7, ease }} className="mt-10 lg:mr-[-120px]">
            <QuickSearch />
          </motion.div>

          <motion.dl
            className="mt-10 grid max-w-md grid-cols-3 gap-6"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.95 }}
          >
            {[
              { v: site ? formatNumber(site.summary.active_properties) : "—", l: "объектов в каталоге" },
              { v: site ? formatNumber(site.summary.total_deals) : "—", l: "сделок закрыто" },
              { v: site ? String(site.summary.realtors) : "—", l: "экспертов" },
            ].map((s) => (
              <div key={s.l}>
                <dt className="sr-only">{s.l}</dt>
                <dd className="display text-[1.9rem] leading-none text-ink">{s.v}</dd>
                <dd className="mt-1.5 text-xs leading-snug text-muted">{s.l}</dd>
              </div>
            ))}
          </motion.dl>
        </div>

        <motion.div
          className="relative h-[420px] sm:h-[520px] lg:h-[640px]"
          initial={reduce ? false : { opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.1, delay: 0.15, ease }}
        >
          <div className="absolute inset-0 overflow-hidden rounded-md lg:left-10">
            <SmartImage src={HERO_MAIN} alt="Современный жилой дом с панорамным остеклением" priority sizes="(max-width: 1024px) 100vw, 50vw" />
          </div>
          <motion.div
            className="absolute -bottom-6 left-4 hidden h-48 w-40 overflow-hidden rounded-md border-[6px] border-canvas shadow-lift sm:block lg:-left-6 lg:h-60 lg:w-48"
            initial={reduce ? false : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.6, ease }}
          >
            <SmartImage src={HERO_INSET} alt="Светлая гостиная" sizes="200px" />
          </motion.div>
          <div className="absolute right-4 top-4 rounded-sm bg-white/92 px-4 py-3 shadow-soft backdrop-blur">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Курс для расчётов</p>
            <p className="mt-0.5 text-sm font-bold">1 $ = {site ? site.usd_rate.toFixed(2).replace(".", ",") : "—"} сом</p>
          </div>
        </motion.div>
      </div>
      <div aria-hidden className="pointer-events-none absolute -right-32 top-24 hidden h-[560px] w-[560px] rounded-full border border-gold/25 lg:block" />
    </section>
  );
}
