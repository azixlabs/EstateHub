"use client";

import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import { useFavorites } from "@/hooks/use-favorites";
import { cn } from "@/lib/utils";

export function FavoriteButton({
  propertyId,
  className,
  variant = "overlay",
  withLabel = false,
}: {
  propertyId: number;
  className?: string;
  variant?: "overlay" | "outline";
  withLabel?: boolean;
}) {
  const { isFavorite, toggle, pending } = useFavorites();
  const active = isFavorite(propertyId);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(propertyId);
      }}
      disabled={pending === propertyId}
      aria-pressed={active}
      aria-label={active ? "Удалить из избранного" : "Добавить в избранное"}
      className={cn(
        "z-10 inline-flex items-center justify-center gap-2 rounded-sm transition-colors duration-200",
        variant === "overlay" && "size-9 bg-white/90 text-ink shadow-sm backdrop-blur hover:bg-white",
        variant === "outline" && "h-11 min-w-11 border border-line bg-surface px-3 text-ink hover:border-ink",
        className,
      )}
    >
      <motion.span key={String(active)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 18 }}>
        <Heart className={cn("size-[18px] transition-colors", active ? "fill-danger text-danger" : "text-ink")} strokeWidth={1.8} />
      </motion.span>
      {withLabel && <span className="text-sm font-semibold">{active ? "В избранном" : "В избранное"}</span>}
    </button>
  );
}
