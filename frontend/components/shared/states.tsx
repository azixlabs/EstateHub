"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { AlertTriangle, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Продуманное пустое состояние списка. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: { label: string; href?: string; onClick?: () => void };
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-md border border-dashed border-sand-deep bg-surface/60 px-6 py-16 text-center", className)}>
      <div className="relative mb-5 grid size-16 place-items-center">
        <span className="absolute inset-0 rotate-45 rounded-sm border border-gold/40" aria-hidden />
        <Icon className="size-7 text-forest" strokeWidth={1.5} aria-hidden />
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      {description && <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{description}</p>}
      {action &&
        (action.href ? (
          <Button asChild className="mt-6" variant="outline">
            <Link href={action.href}>{action.label}</Link>
          </Button>
        ) : (
          <Button className="mt-6" variant="outline" onClick={action.onClick}>
            {action.label}
          </Button>
        ))}
    </div>
  );
}

export function ErrorState({ message, onRetry, className }: { message: string; onRetry?: () => void; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-md border border-danger/20 bg-danger-soft/50 px-6 py-12 text-center", className)} role="alert">
      <AlertTriangle className="mb-3 size-7 text-danger" strokeWidth={1.6} aria-hidden />
      <p className="max-w-md text-sm font-medium text-ink">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-5" onClick={onRetry}>
          <RotateCcw /> Повторить
        </Button>
      )}
    </div>
  );
}

/** Пагинация с сокращением длинных диапазонов. */
export function Pagination({ page, lastPage, onChange, className }: { page: number; lastPage: number; onChange: (page: number) => void; className?: string }) {
  if (lastPage <= 1) return null;
  const pages: (number | "…")[] = [];
  for (let p = 1; p <= lastPage; p++) {
    if (p === 1 || p === lastPage || Math.abs(p - page) <= 1) pages.push(p);
    else if (pages[pages.length - 1] !== "…") pages.push("…");
  }
  return (
    <nav className={cn("flex items-center justify-center gap-1.5", className)} aria-label="Страницы">
      <Button variant="outline" size="icon" onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Предыдущая страница">
        <ChevronLeft />
      </Button>
      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`gap-${i}`} className="px-1 text-muted">
            …
          </span>
        ) : (
          <Button
            key={p}
            variant={p === page ? "primary" : "ghost"}
            size="icon"
            onClick={() => onChange(p)}
            aria-current={p === page ? "page" : undefined}
            aria-label={`Страница ${p}`}
          >
            {p}
          </Button>
        ),
      )}
      <Button variant="outline" size="icon" onClick={() => onChange(page + 1)} disabled={page >= lastPage} aria-label="Следующая страница">
        <ChevronRight />
      </Button>
    </nav>
  );
}
