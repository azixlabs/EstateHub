"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ExternalLink, Info, Star, UserCheck } from "lucide-react";
import { PageTitle } from "@/components/dashboard/shell";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, Badge, Skeleton, Switch } from "@/components/ui/misc";
import { errorMessage } from "@/lib/api";
import { adminService } from "@/services";
import type { Realtor } from "@/types";

function RealtorRow({ r }: { r: Realtor }) {
  const queryClient = useQueryClient();
  const [position, setPosition] = useState(r.position);
  const [deals, setDeals] = useState(String(r.deals_count));
  const mutation = useMutation({
    mutationFn: (body: { position?: string; deals_count?: number; is_public?: boolean }) => adminService.updateRealtor(r.id, body),
    onSuccess: () => {
      toast.success("Профиль риелтора обновлён");
      queryClient.invalidateQueries({ queryKey: ["admin-realtors"] });
      queryClient.invalidateQueries({ queryKey: ["realtors"] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const dirty = position !== r.position || deals !== String(r.deals_count);
  return (
    <tr className="border-b border-line/70 last:border-0">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <Avatar src={r.avatar_url} name={r.name} className="size-10 text-xs" />
          <div>
            <p className="font-semibold">{r.name}</p>
            <p className="text-xs text-muted">{r.email}</p>
          </div>
        </div>
      </td>
      <td className="px-3 py-3">
        <Input value={position} onChange={(e) => setPosition(e.target.value)} className="h-9 w-52 text-[13px]" aria-label="Должность" />
      </td>
      <td className="px-3 py-3">
        <Input value={deals} onChange={(e) => setDeals(e.target.value)} type="number" min={0} className="h-9 w-24 text-[13px]" aria-label="Количество сделок" />
      </td>
      <td className="whitespace-nowrap px-3 py-3 text-[13px]">
        {r.active_properties} акт.
        <span className="ml-3 inline-flex items-center gap-1 text-muted">
          <Star className="size-3.5 fill-gold text-gold" aria-hidden /> {r.rating?.toFixed(1) ?? "—"}
        </span>
      </td>
      <td className="px-3 py-3">
        <div className="flex items-center gap-2">
          <Switch checked={r.is_public} onCheckedChange={(c) => mutation.mutate({ is_public: c })} aria-label="Показывать на сайте" />
          {r.status === "blocked" && <Badge tone="danger">Заблокирован</Badge>}
        </div>
      </td>
      <td className="px-4 py-3 text-right">
        <div className="flex justify-end gap-1">
          {dirty && (
            <Button size="sm" loading={mutation.isPending} onClick={() => mutation.mutate({ position, deals_count: Number(deals) })}>
              Сохранить
            </Button>
          )}
          <Button asChild variant="ghost" size="icon-sm" aria-label="Открыть публичную страницу">
            <Link href={`/realtors/${r.id}`}>
              <ExternalLink />
            </Link>
          </Button>
        </div>
      </td>
    </tr>
  );
}

export default function AdminRealtorsPage() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin-realtors"], queryFn: adminService.realtors });
  return (
    <>
      <PageTitle title="Риелторы" description="Публичные профили специалистов агентства" />
      <div className="mb-4 flex items-start gap-3 rounded-md border border-info/20 bg-info-soft px-4 py-3 text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-info" aria-hidden />
        <p>Чтобы добавить риелтора, назначьте пользователю роль «Риелтор» в разделе «Пользователи». Самостоятельная регистрация риелторов запрещена.</p>
      </div>
      <div className="rounded-md bg-surface shadow-soft">
        {error ? (
          <ErrorState className="m-4" message={errorMessage(error)} onRetry={() => refetch()} />
        ) : isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : !data?.length ? (
          <EmptyState className="m-4 border-0" icon={UserCheck} title="Риелторов пока нет" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th className="px-4 py-3 font-medium">Риелтор</th>
                  <th className="px-3 py-3 font-medium">Должность</th>
                  <th className="px-3 py-3 font-medium">Сделок</th>
                  <th className="px-3 py-3 font-medium">Объекты и рейтинг</th>
                  <th className="px-3 py-3 font-medium">На сайте</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {data.map((r) => (
                  <RealtorRow key={r.id} r={r} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
