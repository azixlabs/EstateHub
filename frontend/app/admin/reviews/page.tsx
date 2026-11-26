"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Eye, EyeOff, Star, Trash2 } from "lucide-react";
import { PageTitle } from "@/components/dashboard/shell";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Badge, Skeleton } from "@/components/ui/misc";
import { errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { adminService } from "@/services";

export default function AdminReviewsPage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("");
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin-reviews", status], queryFn: () => adminService.reviews(status) });
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
    queryClient.invalidateQueries({ queryKey: ["reviews"] });
  };
  const publish = useMutation({
    mutationFn: ({ id, v }: { id: number; v: boolean }) => adminService.publishReview(id, v),
    onSuccess: (_, { v }) => {
      toast.success(v ? "Отзыв опубликован" : "Отзыв скрыт");
      invalidate();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <>
      <PageTitle title="Отзывы клиентов" description="Публикация отзывов после проверки" />
      <div className="mb-4 flex gap-1">
        {[
          { v: "", l: "Все" },
          { v: "pending", l: "Ожидают проверки" },
          { v: "published", l: "Опубликованные" },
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
        <EmptyState icon={Star} title="Отзывов нет" />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {data.map((r) => (
            <article key={r.id} className="flex flex-col rounded-md bg-surface p-5 shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{r.author_name}</p>
                  <p className="text-xs text-muted">
                    {r.realtor ? `о риелторе ${r.realtor.name}` : "об агентстве"} · {formatDate(r.created_at)}
                  </p>
                </div>
                <div className="flex flex-wrap justify-end gap-1">
                  {r.is_demo && <Badge tone="gold">Демо</Badge>}
                  <Badge tone={r.is_published ? "success" : "warning"}>{r.is_published ? "Опубликован" : "На проверке"}</Badge>
                </div>
              </div>
              <div className="mt-3 flex" aria-label={`Оценка ${r.rating} из 5`}>
                {Array.from({ length: 5 }).map((_, s) => (
                  <Star key={s} className={cn("size-3.5", s < r.rating ? "fill-gold text-gold" : "text-sand-deep")} aria-hidden />
                ))}
              </div>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">{r.text}</p>
              <div className="mt-4 flex justify-end gap-1">
                <Button size="sm" variant={r.is_published ? "ghost" : "forest"} onClick={() => publish.mutate({ id: r.id, v: !r.is_published })}>
                  {r.is_published ? <EyeOff /> : <Eye />} {r.is_published ? "Скрыть" : "Опубликовать"}
                </Button>
                <ConfirmDialog
                  title="Удалить отзыв?"
                  confirmLabel="Удалить"
                  destructive
                  onConfirm={async () => {
                    try {
                      await adminService.deleteReview(r.id);
                      toast.success("Отзыв удалён");
                      invalidate();
                    } catch (e) {
                      toast.error(errorMessage(e));
                    }
                  }}
                  trigger={
                    <Button size="sm" variant="ghost" className="text-danger hover:bg-danger-soft" aria-label="Удалить отзыв">
                      <Trash2 />
                    </Button>
                  }
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
