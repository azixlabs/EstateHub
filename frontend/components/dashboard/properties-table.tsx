"use client";

import Link from "next/link";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Building2, CheckCircle2, Eye, Heart, MoreHorizontal, Pencil, Search, Sparkles, Trash2, XCircle, ClipboardList, ArrowRightLeft } from "lucide-react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { SmartImage } from "@/components/shared/smart-image";
import { EmptyState, ErrorState, Pagination } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Badge, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, Skeleton } from "@/components/ui/misc";
import { useDebounce, usePropertyTypes } from "@/hooks/use-lookups";
import { errorMessage } from "@/lib/api";
import { PROPERTY_STATUS } from "@/lib/constants";
import { formatPrice, formatRelative } from "@/lib/format";
import { adminService, propertyService, realtorService } from "@/services";
import type { PropertyListItem, PropertyStatus } from "@/types";

/** Допустимые переходы статуса для риелтора (дублирует серверную проверку для удобства интерфейса). */
const REALTOR_TRANSITIONS: Record<PropertyStatus, PropertyStatus[]> = {
  draft: ["moderation", "archived"],
  rejected: ["draft", "moderation", "archived"],
  moderation: ["draft"],
  published: ["reserved", "sold", "rented", "archived"],
  reserved: ["published", "sold", "rented", "archived"],
  sold: ["published", "archived"],
  rented: ["published", "archived"],
  archived: ["draft", "moderation"],
};

const TRANSITION_LABEL: Partial<Record<PropertyStatus, string>> = {
  moderation: "Отправить на модерацию",
  draft: "Вернуть в черновики",
  published: "Снова опубликовать",
  reserved: "Забронирован",
  sold: "Продан",
  rented: "Сдан в аренду",
  archived: "В архив",
};

function allowedTargets(p: PropertyListItem, admin: boolean): PropertyStatus[] {
  if (admin) return (Object.keys(PROPERTY_STATUS) as PropertyStatus[]).filter((s) => s !== p.status);
  return REALTOR_TRANSITIONS[p.status].filter((s) => !(s === "sold" && p.deal_type !== "sale") && !(s === "rented" && p.deal_type !== "rent"));
}

function RejectDialog({ property, onClose }: { property: PropertyListItem | null; onClose: () => void }) {
  const [comment, setComment] = useState("");
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => adminService.moderate(property!.id, "reject", comment),
    onSuccess: () => {
      toast.success("Объявление отклонено, риелтор получил уведомление");
      queryClient.invalidateQueries({ queryKey: ["manage-properties"] });
      setComment("");
      onClose();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <Dialog open={!!property} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Отклонить объявление</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <p className="mb-4 text-sm text-muted">{property?.title}</p>
          <Field label="Причина отклонения" htmlFor="rej" hint="Риелтор увидит комментарий в кабинете">
            <Textarea id="rej" value={comment} onChange={(e) => setComment(e.target.value)} rows={3} placeholder="Например: добавьте фотографии фасада и уточните площадь" />
          </Field>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Отмена
          </Button>
          <Button variant="danger" disabled={comment.trim().length < 5} loading={mutation.isPending} onClick={() => mutation.mutate()}>
            Отклонить
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function PropertiesTable({ mode, defaultStatus = "", moderation = false }: { mode: "realtor" | "admin"; defaultStatus?: string; moderation?: boolean }) {
  const admin = mode === "admin";
  const queryClient = useQueryClient();
  const { data: types } = usePropertyTypes();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState(defaultStatus);
  const [deal, setDeal] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const [rejecting, setRejecting] = useState<PropertyListItem | null>(null);
  const debounced = useDebounce(q, 400);

  const params = { q: debounced, status, deal, type, page, per_page: 12 };
  const { data, isLoading, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ["manage-properties", mode, params],
    queryFn: () => (admin ? adminService.properties(params) : realtorService.myProperties(params)),
    placeholderData: keepPreviousData,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["manage-properties"] });
    queryClient.invalidateQueries({ queryKey: ["realtor-stats"] });
    queryClient.invalidateQueries({ queryKey: ["properties"] });
  };

  const statusMutation = useMutation({
    mutationFn: ({ id, s }: { id: number; s: PropertyStatus }) => propertyService.setStatus(id, s),
    onSuccess: (p) => {
      toast.success(`Статус изменён: ${PROPERTY_STATUS[p.status].label}`);
      invalidate();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const approve = useMutation({
    mutationFn: (id: number) => adminService.moderate(id, "approve"),
    onSuccess: () => {
      toast.success("Объявление опубликовано");
      invalidate();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const feature = useMutation({
    mutationFn: ({ id, v }: { id: number; v: boolean }) => adminService.feature(id, v),
    onSuccess: (p) => {
      toast.success(p.is_featured ? "Добавлено в рекомендуемые" : "Убрано из рекомендуемых");
      invalidate();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const remove = async (id: number) => {
    try {
      await propertyService.remove(id);
      toast.success("Объявление удалено");
      invalidate();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const items = data?.data ?? [];

  return (
    <div className="rounded-md bg-surface shadow-soft">
      {!moderation && (
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <Input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Название, адрес или ID"
              className="h-10 pl-9"
              aria-label="Поиск объявлений"
            />
          </div>
          <NativeSelect value={status} onChange={(e) => (setStatus(e.target.value), setPage(1))} className="h-10" aria-label="Статус">
            <option value="">Все статусы</option>
            {Object.entries(PROPERTY_STATUS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect value={deal} onChange={(e) => (setDeal(e.target.value), setPage(1))} className="h-10" aria-label="Тип сделки">
            <option value="">Продажа и аренда</option>
            <option value="sale">Продажа</option>
            <option value="rent">Аренда</option>
          </NativeSelect>
          <NativeSelect value={type} onChange={(e) => (setType(e.target.value), setPage(1))} className="h-10" aria-label="Категория">
            <option value="">Все категории</option>
            {types?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </NativeSelect>
        </div>
      )}

      {error ? (
        <ErrorState className="m-4" message={errorMessage(error)} onRetry={() => refetch()} />
      ) : isLoading ? (
        <div className="space-y-2 p-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          className="m-4 border-0"
          icon={moderation ? CheckCircle2 : Building2}
          title={moderation ? "Очередь модерации пуста" : "Объявлений не найдено"}
          description={moderation ? "Все объявления проверены." : admin ? "Измените параметры фильтра." : "Создайте первое объявление — оно появится здесь."}
          action={!admin && !moderation ? { label: "Создать объявление", href: "/realtor/properties/new" } : undefined}
        />
      ) : (
        <div className={isPlaceholderData ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th className="px-4 py-3 font-medium">Объект</th>
                  <th className="px-3 py-3 font-medium">Цена</th>
                  <th className="px-3 py-3 font-medium">Статус</th>
                  <th className="px-3 py-3 font-medium">Активность</th>
                  {admin && <th className="px-3 py-3 font-medium">Риелтор</th>}
                  <th className="px-3 py-3 font-medium">Обновлено</th>
                  <th className="px-4 py-3 text-right font-medium">Действия</th>
                </tr>
              </thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p.id} className="border-b border-line/70 last:border-0 hover:bg-canvas/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xs bg-sand">
                          <SmartImage src={p.cover_url} alt="" sizes="64px" />
                        </div>
                        <div className="min-w-0">
                          <Link href={`/properties/${p.id}`} className="line-clamp-1 font-semibold hover:text-forest">
                            {p.title}
                          </Link>
                          <p className="text-xs text-muted">
                            #{p.id} · {p.type.name} · {p.district.name}
                          </p>
                          {p.status === "rejected" && p.moderation_comment && <p className="mt-0.5 line-clamp-1 text-xs text-danger">{p.moderation_comment}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <p className="font-semibold">{formatPrice(p).main}</p>
                      <p className="text-xs text-muted">{p.deal_type === "sale" ? "Продажа" : "Аренда"}</p>
                    </td>
                    <td className="px-3 py-3">
                      <Badge tone={PROPERTY_STATUS[p.status].tone} dot>
                        {PROPERTY_STATUS[p.status].label}
                      </Badge>
                      {p.is_featured && <Sparkles className="ml-1.5 inline size-3.5 text-gold" aria-label="Рекомендуемый" />}
                    </td>
                    <td className="px-3 py-3 text-xs text-muted">
                      <span className="mr-3 inline-flex items-center gap-1" title="Просмотры">
                        <Eye className="size-3.5" aria-hidden /> {p.views_count}
                      </span>
                      <span className="mr-3 inline-flex items-center gap-1" title="Заявки">
                        <ClipboardList className="size-3.5" aria-hidden /> {p.requests_count ?? 0}
                      </span>
                      <span className="inline-flex items-center gap-1" title="В избранном">
                        <Heart className="size-3.5" aria-hidden /> {p.favorites_count ?? 0}
                      </span>
                    </td>
                    {admin && <td className="whitespace-nowrap px-3 py-3 text-[13px]">{p.realtor_name}</td>}
                    <td className="whitespace-nowrap px-3 py-3 text-xs text-muted">{formatRelative(p.updated_at)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {admin && p.status === "moderation" && (
                          <>
                            <Button size="sm" variant="forest" loading={approve.isPending && approve.variables === p.id} onClick={() => approve.mutate(p.id)}>
                              <CheckCircle2 /> Одобрить
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => setRejecting(p)}>
                              <XCircle /> Отклонить
                            </Button>
                          </>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon-sm" aria-label={`Действия с объявлением ${p.title}`}>
                              <MoreHorizontal />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-60">
                            <DropdownMenuItem asChild>
                              <Link href={`/properties/${p.id}`}>
                                <Eye /> Предпросмотр
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link href={`/realtor/properties/${p.id}/edit`}>
                                <Pencil /> Редактировать
                              </Link>
                            </DropdownMenuItem>
                            {admin && (
                              <DropdownMenuItem onSelect={() => feature.mutate({ id: p.id, v: !p.is_featured })}>
                                <Sparkles /> {p.is_featured ? "Убрать из рекомендуемых" : "В рекомендуемые"}
                              </DropdownMenuItem>
                            )}
                            {allowedTargets(p, admin).length > 0 && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuLabel>
                                  <span className="inline-flex items-center gap-1.5">
                                    <ArrowRightLeft className="size-3" aria-hidden /> Изменить статус
                                  </span>
                                </DropdownMenuLabel>
                                {allowedTargets(p, admin).map((s) => (
                                  <DropdownMenuItem key={s} onSelect={() => statusMutation.mutate({ id: p.id, s })}>
                                    <span className="size-2 rounded-full bg-current opacity-60" aria-hidden />
                                    {admin ? PROPERTY_STATUS[s].label : (TRANSITION_LABEL[s] ?? PROPERTY_STATUS[s].label)}
                                  </DropdownMenuItem>
                                ))}
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                        <ConfirmDialog
                          title="Удалить объявление?"
                          description={`«${p.title}» и все связанные заявки будут удалены без возможности восстановления.`}
                          confirmLabel="Удалить"
                          destructive
                          onConfirm={() => remove(p.id)}
                          trigger={
                            <Button variant="ghost" size="icon-sm" aria-label="Удалить" className="text-danger hover:bg-danger-soft">
                              <Trash2 />
                            </Button>
                          }
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col items-center justify-between gap-3 border-t border-line px-4 py-3 sm:flex-row">
            <p className="text-xs text-muted">Всего: {data?.meta.total ?? 0}</p>
            <Pagination page={page} lastPage={data?.meta.last_page ?? 1} onChange={setPage} />
          </div>
        </div>
      )}
      <RejectDialog property={rejecting} onClose={() => setRejecting(null)} />
    </div>
  );
}
