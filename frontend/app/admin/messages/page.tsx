"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { CheckCheck, Mail, MessageSquare, Phone, RotateCcw } from "lucide-react";
import { PageTitle } from "@/components/dashboard/shell";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Badge, Skeleton } from "@/components/ui/misc";
import { errorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { adminService } from "@/services";

export default function AdminMessagesPage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("new");
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin-messages", status], queryFn: () => adminService.messages(status) });
  const mutation = useMutation({
    mutationFn: ({ id, s }: { id: number; s: "new" | "processed" }) => adminService.setMessageStatus(id, s),
    onSuccess: () => {
      toast.success("Статус обновлён");
      queryClient.invalidateQueries({ queryKey: ["admin-messages"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <>
      <PageTitle title="Обратная связь" description="Сообщения из формы на сайте" />
      <div className="mb-4 flex gap-1">
        {[
          { v: "new", l: "Новые" },
          { v: "processed", l: "Обработанные" },
          { v: "", l: "Все" },
        ].map((t) => (
          <button
            key={t.v}
            onClick={() => setStatus(t.v)}
            aria-pressed={status === t.v}
            className={cn("h-9 rounded-sm px-3.5 text-[13px] font-semibold transition", status === t.v ? "bg-ink text-white" : "bg-surface text-muted hover:text-ink")}
          >
            {t.l}
          </button>
        ))}
      </div>
      {error ? (
        <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />
      ) : isLoading ? (
        <Skeleton className="h-60 rounded-md" />
      ) : !data?.length ? (
        <EmptyState icon={MessageSquare} title="Сообщений нет" />
      ) : (
        <div className="space-y-3">
          {data.map((m) => (
            <article key={m.id} className="rounded-md bg-surface p-5 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    {m.name} {m.subject && <span className="font-normal text-muted">· {m.subject}</span>}
                  </p>
                  <p className="mt-1 flex flex-wrap gap-x-4 text-xs text-muted">
                    <a href={`mailto:${m.email}`} className="inline-flex items-center gap-1 hover:text-forest">
                      <Mail className="size-3" aria-hidden /> {m.email}
                    </a>
                    {m.phone && (
                      <a href={`tel:${m.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1 hover:text-forest">
                        <Phone className="size-3" aria-hidden /> {m.phone}
                      </a>
                    )}
                    <span>{formatDateTime(m.created_at)}</span>
                  </p>
                </div>
                <Badge tone={m.status === "new" ? "info" : "neutral"}>{m.status === "new" ? "Новое" : "Обработано"}</Badge>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-soft">{m.message}</p>
              <div className="mt-4 flex justify-end">
                {m.status === "new" ? (
                  <Button size="sm" variant="forest" onClick={() => mutation.mutate({ id: m.id, s: "processed" })}>
                    <CheckCheck /> Отметить обработанным
                  </Button>
                ) : (
                  <Button size="sm" variant="ghost" onClick={() => mutation.mutate({ id: m.id, s: "new" })}>
                    <RotateCcw /> Вернуть в новые
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
