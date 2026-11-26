"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { History, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PropertyCard, PropertyCardSkeleton } from "@/components/property/property-card";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { formatRelative } from "@/lib/format";
import { profileService } from "@/services";

export default function HistoryPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["history"], queryFn: profileService.history });
  const clear = useMutation({
    mutationFn: profileService.clearHistory,
    onSuccess: () => {
      toast.success("История очищена");
      queryClient.invalidateQueries({ queryKey: ["history"] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (error) return <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />;
  if (isLoading)
    return (
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <PropertyCardSkeleton key={i} />
        ))}
      </div>
    );
  if (!data?.length)
    return <EmptyState icon={History} title="Вы ещё ничего не смотрели" description="Здесь появятся объекты, которые вы открывали, будучи авторизованным." action={{ label: "Открыть каталог", href: "/catalog" }} />;

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-muted">Последние просмотренные объекты</p>
        <ConfirmDialog
          title="Очистить историю просмотров?"
          description="Список просмотренных объектов будет удалён из вашего аккаунта."
          confirmLabel="Очистить"
          destructive
          onConfirm={() => clear.mutateAsync()}
          trigger={
            <Button variant="ghost" size="sm">
              <Trash2 /> Очистить
            </Button>
          }
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {data.map((p) => (
          <div key={p.id}>
            <PropertyCard p={p} />
            {p.last_viewed_at && <p className="mt-2 text-xs text-muted">Просмотрено {formatRelative(p.last_viewed_at)}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
