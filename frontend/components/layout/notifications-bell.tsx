"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, BellOff } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/misc";
import { notificationService } from "@/services";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";

export function NotificationsBell() {
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: ["notifications"], queryFn: notificationService.list, refetchInterval: 60_000 });
  const readAll = useMutation({
    mutationFn: notificationService.readAll,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });
  const readOne = useMutation({
    mutationFn: notificationService.read,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });
  const unread = data?.meta.unread ?? 0;
  const items = data?.data ?? [];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="relative grid size-10 place-items-center rounded-sm transition hover:bg-sand" aria-label={`Уведомления, непрочитанных: ${unread}`}>
        <Bell className="size-[19px]" strokeWidth={1.8} />
        {unread > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-danger ring-2 ring-canvas" />}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[min(360px,calc(100vw-24px))] p-0">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <p className="text-sm font-semibold">Уведомления</p>
          {unread > 0 && (
            <button className="text-xs font-semibold text-forest hover:underline" onClick={() => readAll.mutate()}>
              Прочитать все
            </button>
          )}
        </div>
        <div className="max-h-[380px] overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-10 text-center text-sm text-muted">
              <BellOff className="size-5" aria-hidden />
              Новых уведомлений нет
            </div>
          ) : (
            items.map((n) => {
              const content = (
                <>
                  <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", n.is_read ? "bg-transparent" : "bg-gold")} aria-hidden />
                  <span className="min-w-0">
                    <span className="block text-[13px] font-semibold text-ink">{n.title}</span>
                    {n.body && <span className="mt-0.5 block text-[13px] leading-snug text-muted">{n.body}</span>}
                    <span className="mt-1 block text-[11px] text-muted/80">{formatRelative(n.created_at)}</span>
                  </span>
                </>
              );
              const cls = "flex gap-3 border-b border-line/70 px-4 py-3 text-left transition last:border-0 hover:bg-canvas";
              return n.link ? (
                <Link key={n.id} href={n.link} className={cls} onClick={() => !n.is_read && readOne.mutate(n.id)}>
                  {content}
                </Link>
              ) : (
                <button key={n.id} className={cn(cls, "w-full")} onClick={() => !n.is_read && readOne.mutate(n.id)}>
                  {content}
                </button>
              );
            })
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
