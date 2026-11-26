"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import { Building2 } from "lucide-react";
import { cn, resolveImage } from "@/lib/utils";

interface SmartImageProps extends Omit<ImageProps, "src" | "alt"> {
  src?: string | null;
  alt: string;
  fallbackLabel?: string;
}

/**
 * next/image с плавным появлением и аккуратной заглушкой,
 * если изображение недоступно (нет сети или файл удалён).
 */
export function SmartImage({ src, alt, className, fallbackLabel, fill = true, sizes = "(max-width: 768px) 100vw, 50vw", ...props }: SmartImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const url = resolveImage(src);

  if (!url || failed) {
    return (
      <div className={cn("absolute inset-0 flex flex-col items-center justify-center gap-2 bg-sand text-muted", className)} role="img" aria-label={alt}>
        <div className="absolute inset-0 opacity-[0.35] [background-image:linear-gradient(135deg,transparent_48%,var(--color-sand-deep)_49%,var(--color-sand-deep)_51%,transparent_52%)] [background-size:18px_18px]" />
        <Building2 className="relative size-7 text-gold" strokeWidth={1.4} aria-hidden />
        {fallbackLabel && <span className="relative px-4 text-center text-xs font-medium">{fallbackLabel}</span>}
      </div>
    );
  }

  return (
    <Image
      src={url}
      alt={alt}
      fill={fill}
      sizes={sizes}
      className={cn("object-cover transition-[opacity,transform] duration-700 ease-out", loaded ? "opacity-100" : "opacity-0", className)}
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      {...props}
    />
  );
}
