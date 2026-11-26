"use client";

import useEmblaCarousel from "embla-carousel-react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { SmartImage } from "@/components/shared/smart-image";
import { cn } from "@/lib/utils";
import type { PropertyImage } from "@/types";

function Lightbox({ images, start, title, onClose }: { images: PropertyImage[]; start: number; title: string; onClose: () => void }) {
  const [emblaRef, embla] = useEmblaCarousel({ loop: images.length > 1, startIndex: start });
  const [index, setIndex] = useState(start);

  useEffect(() => {
    if (!embla) return;
    const onSelect = () => setIndex(embla.selectedScrollSnap());
    embla.on("select", onSelect);
    return () => {
      embla.off("select", onSelect);
    };
  }, [embla]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") embla?.scrollNext();
      if (e.key === "ArrowLeft") embla?.scrollPrev();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [embla, onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[60] flex flex-col bg-[#0d1a16]/97"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label={`Фотографии: ${title}`}
    >
      <div className="flex items-center justify-between px-4 py-3 text-white/80 sm:px-6">
        <p className="truncate pr-4 text-sm">{title}</p>
        <div className="flex items-center gap-4">
          <span className="text-sm tabular-nums">
            {index + 1} / {images.length}
          </span>
          <button onClick={onClose} className="grid size-10 place-items-center rounded-sm hover:bg-white/10" aria-label="Закрыть просмотр">
            <X className="size-5" />
          </button>
        </div>
      </div>
      <div className="relative flex-1 overflow-hidden" ref={emblaRef}>
        <div className="flex h-full">
          {images.map((img, i) => (
            <div key={img.id} className="relative h-full min-w-0 flex-[0_0_100%]">
              <SmartImage src={img.url} alt={`${title} — фото ${i + 1}`} sizes="100vw" className="!object-contain" />
            </div>
          ))}
        </div>
        {images.length > 1 && (
          <>
            <button onClick={() => embla?.scrollPrev()} className="absolute left-3 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="Предыдущее фото">
              <ChevronLeft className="size-6" />
            </button>
            <button onClick={() => embla?.scrollNext()} className="absolute right-3 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="Следующее фото">
              <ChevronRight className="size-6" />
            </button>
          </>
        )}
      </div>
      <div className="scrollbar-none flex justify-center gap-2 overflow-x-auto px-4 py-4">
        {images.map((img, i) => (
          <button
            key={img.id}
            onClick={() => embla?.scrollTo(i)}
            className={cn("relative h-14 w-20 shrink-0 overflow-hidden rounded-xs ring-2 transition", i === index ? "ring-gold" : "opacity-50 ring-transparent hover:opacity-90")}
            aria-label={`Фото ${i + 1}`}
          >
            <SmartImage src={img.url} alt="" sizes="80px" />
          </button>
        ))}
      </div>
    </motion.div>
  );
}

/** Галерея объекта: мозаика на десктопе, карусель на мобильных, полноэкранный просмотр. */
export function PropertyGallery({ images, title }: { images: PropertyImage[]; title: string }) {
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [emblaRef, embla] = useEmblaCarousel({ loop: images.length > 1 });
  const [index, setIndex] = useState(0);
  const close = useCallback(() => setLightbox(null), []);

  useEffect(() => {
    if (!embla) return;
    const onSelect = () => setIndex(embla.selectedScrollSnap());
    embla.on("select", onSelect);
    return () => {
      embla.off("select", onSelect);
    };
  }, [embla]);

  if (images.length === 0) {
    return (
      <div className="relative aspect-[16/9] overflow-hidden rounded-md">
        <SmartImage src={null} alt={title} fallbackLabel="Фотографии появятся позже" />
      </div>
    );
  }

  const [main, ...rest] = images;

  return (
    <>
      {/* Мобильная карусель */}
      <div className="relative -mx-4 overflow-hidden sm:mx-0 sm:rounded-md md:hidden">
        <div ref={emblaRef} className="overflow-hidden">
          <div className="flex">
            {images.map((img, i) => (
              <button key={img.id} className="relative aspect-[4/3] min-w-0 flex-[0_0_100%]" onClick={() => setLightbox(i)} aria-label={`Открыть фото ${i + 1}`}>
                <SmartImage src={img.url} alt={`${title} — фото ${i + 1}`} priority={i === 0} sizes="100vw" />
              </button>
            ))}
          </div>
        </div>
        <span className="absolute bottom-3 right-3 rounded-xs bg-ink/70 px-2 py-1 text-xs font-semibold text-white tabular-nums">
          {index + 1} / {images.length}
        </span>
      </div>

      {/* Десктоп: асимметричная мозаика */}
      <div className={cn("hidden gap-2 md:grid", rest.length >= 2 ? "h-[520px] grid-cols-[1.6fr_1fr] grid-rows-2" : "h-[480px] grid-cols-1")}>
        <button className={cn("group relative overflow-hidden rounded-l-md", rest.length >= 2 ? "row-span-2" : "rounded-md")} onClick={() => setLightbox(0)} aria-label="Открыть фото 1">
          <SmartImage src={main.url} alt={`${title} — главное фото`} priority sizes="(max-width: 1280px) 60vw, 800px" className="group-hover:scale-[1.02]" />
        </button>
        {rest.length >= 2 &&
          rest.slice(0, 2).map((img, i) => (
            <button
              key={img.id}
              className={cn("group relative overflow-hidden", i === 0 ? "rounded-tr-md" : "rounded-br-md")}
              onClick={() => setLightbox(i + 1)}
              aria-label={`Открыть фото ${i + 2}`}
            >
              <SmartImage src={img.url} alt={`${title} — фото ${i + 2}`} sizes="40vw" className="group-hover:scale-[1.03]" />
              {i === 1 && images.length > 3 && (
                <span className="absolute inset-0 grid place-items-center bg-ink/45 text-lg font-semibold text-white transition group-hover:bg-ink/55">
                  +{images.length - 3} фото
                </span>
              )}
            </button>
          ))}
      </div>
      <div className="mt-3 hidden justify-end md:flex">
        <button onClick={() => setLightbox(0)} className="inline-flex items-center gap-2 text-sm font-semibold text-forest hover:underline">
          <Expand className="size-4" aria-hidden /> Смотреть все {images.length} фото
        </button>
      </div>

      <AnimatePresence>{lightbox !== null && <Lightbox images={images} start={lightbox} title={title} onClose={close} />}</AnimatePresence>
    </>
  );
}
