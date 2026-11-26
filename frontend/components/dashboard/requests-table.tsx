"use client";

import Link from "next/link";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CalendarCheck, CheckCheck, ClipboardList, Hourglass, Mail, Phone, Search, XCircle } from "lucide-react";
import { EmptyState, ErrorState, Pagination } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Badge, Skeleton } from "@/components/ui/misc";
import { useDebounce } from "@/hooks/use-lookups";
import { errorMessage } from "@/lib/api";
import { REQUEST_STATUS } from "@/lib/constants";
import { formatDate, formatDateTime, formatRelative, todayIso } from "@/lib/format";
import { cn } from "@/lib/utils";
import { requestService } from "@/services";
import type { RequestStatus, ViewingRequest } from "@/types";

const TABS: { v: string; l: string }[] = [
  { v: "", l: "Все" },
  { v: "new", l: "Новые" },
  { v: "in_review", l: "На рассмотрении" },
  { v: "confirmed", l: "Подтверждены" },
  { v: "completed", l: "Состоялись" },
  { v: "rejected,cancelled", l: "Отклонены и отменены" },
];

type Action = { request: ViewingRequest; status: RequestStatus } | null;

function ActionDialog({ action, onClose }: { action: Action; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [comment, setComment] = useState("");

  useEffect(() => {
    if (!action) return;
    const r = action.request;
    setDate(r.scheduled_at ? r.scheduled_at.slice(0, 10) : r.preferred_date);
    setTime(r.scheduled_at ? r.scheduled_at.slice(11, 16) : r.preferred_time);
    setComment(r.realtor_comment ?? "");
  }, [action]);

  const mutation = useMutation({
    mutationFn: () =>
      requestService.setStatus(action!.request.id, {
        status: action!.status,
        ...(action!.status === "confirmed" ? { scheduled_date: date, scheduled_time: time } : {}),
        realtor_comment: comment || null,
      }),
    onSuccess: (r) => {
      toast.success(`Заявка: ${REQUEST_STATUS[r.status].label.toLowerCase()}`, { description: "Клиент получил уведомление" });
      queryClient.invalidateQueries({ queryKey: ["requests"] });
      queryClient.invalidateQueries({ queryKey: ["realtor-stats"] });
      onClose();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (!action) return null;
  const titles: Partial<Record<RequestStatus, string>> = {
    confirmed: action.request.status === "confirmed" ? "Перенести просмотр" : "Подтвердить просмотр",
    rejected: "Отклонить заявку",
    in_review: "Взять в работу",
    completed: "Отметить просмотр состоявшимся",
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{titles[action.status]}</DialogTitle>
          <DialogDescription>
            {action.request.client_name} · {action.request.property.title}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-4">
          {action.status === "confirmed" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Дата просмотра" htmlFor="a-date">
                <Input id="a-date" type="date" min={todayIso()} max={todayIso(90)} value={date} onChange={(e) => setDate(e.target.value)} />
              </Field>
              <Field label="Время" htmlFor="a-time" hint="С 08:00 до 21:00">
                <Input id="a-time" type="time" min="08:00" max="21:00" step={900} value={time} onChange={(e) => setTime(e.target.value)} />
              </Field>
            </div>
          )}
          <Field label="Комментарий для клиента" htmlFor="a-comment">
            <Textarea
              id="a-comment"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={action.status === "rejected" ? "Причина отклонения или альтернативное предложение" : "Например: встречу у входа в подъезд"}
            />
          </Field>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Отмена
          </Button>
          <Button variant={action.status === "rejected" ? "danger" : "primary"} loading={mutation.isPending} onClick={() => mutation.mutate()} disabled={action.status === "confirmed" && (!date || !time)}>
            Сохранить
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function RequestsTable({ admin = false }: { admin?: boolean }) {
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [action, setAction] = useState<Action>(null);
  const debounced = useDebounce(q, 400);
  const { data, isLoading, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ["requests", admin ? "admin" : "realtor", status, debounced, page],
    queryFn: () => requestService.list({ status, q: debounced, page, per_page: 15 }),
    placeholderData: keepPreviousData,
  });

  return (
    <div className="rounded-md bg-surface shadow-soft">
      <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
        <div className="scrollbar-none -mx-1 flex gap-1 overflow-x-auto px-1">
          {TABS.map((t) => (
            <button
              key={t.v}
              onClick={() => (setStatus(t.v), setPage(1))}
              aria-pressed={status === t.v}
              className={cn("h-9 shrink-0 rounded-sm px-3 text-[13px] font-semibold transition", status === t.v ? "bg-ink text-white" : "text-muted hover:bg-sand hover:text-ink")}
            >
              {t.l}
            </button>
          ))}
        </div>
        <div className="relative lg:ml-auto lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} placeholder="Клиент, телефон, объект" className="h-10 pl-9" aria-label="Поиск заявок" />
        </div>
      </div>

      {error ? (
        <ErrorState className="m-4" message={errorMessage(error)} onRetry={() => refetch()} />
      ) : isLoading ? (
        <div className="space-y-2 p-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : !data?.data.length ? (
        <EmptyState className="m-4 border-0" icon={ClipboardList} title="Заявок нет" description="Когда клиенты запишутся на просмотр, заявки появятся здесь." />
      ) : (
        <div className={cn("transition-opacity", isPlaceholderData && "opacity-60")}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th className="px-4 py-3 font-medium">Клиент</th>
                  <th className="px-3 py-3 font-medium">Объект</th>
                  <th className="px-3 py-3 font-medium">Желаемое время</th>
                  <th className="px-3 py-3 font-medium">Назначено</th>
                  <th className="px-3 py-3 font-medium">Статус</th>
                  {admin && <th className="px-3 py-3 font-medium">Риелтор</th>}
                  <th className="px-4 py-3 text-right font-medium">Действия</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((r) => (
                  <tr key={r.id} className="border-b border-line/70 align-top last:border-0 hover:bg-canvas/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold">{r.client_name}</p>
                      <a href={`tel:${r.client_phone.replace(/[^\d+]/g, "")}`} className="mt-0.5 flex items-center gap-1 text-xs text-muted hover:text-forest">
                        <Phone className="size-3" aria-hidden /> {r.client_phone}
                      </a>
                      <a href={`mailto:${r.client_email}`} className="flex items-center gap-1 text-xs text-muted hover:text-forest">
                        <Mail className="size-3" aria-hidden /> {r.client_email}
                      </a>
                    </td>
                    <td className="max-w-64 px-3 py-3">
                      <Link href={`/properties/${r.property.id}`} className="line-clamp-2 font-medium hover:text-forest">
                        {r.property.title}
                      </Link>
                      {r.comment && <p className="mt-1 line-clamp-2 text-xs italic text-muted">«{r.comment}»</p>}
                      <p className="mt-1 text-[11px] text-muted">создана {formatRelative(r.created_at)}</p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      {formatDate(r.preferred_date, { day: "numeric", month: "short" })}, {r.preferred_time}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 font-semibold text-forest">{r.scheduled_at ? formatDateTime(r.scheduled_at) : <span className="font-normal text-muted">—</span>}</td>
                    <td className="px-3 py-3">
                      <Badge tone={REQUEST_STATUS[r.status].tone} dot>
                        {REQUEST_STATUS[r.status].label}
                      </Badge>
                    </td>
                    {admin && <td className="whitespace-nowrap px-3 py-3 text-[13px]">{r.realtor.name}</td>}
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-1">
                        {r.status === "new" && (
                          <Button size="sm" variant="ghost" onClick={() => setAction({ request: r, status: "in_review" })}>
                            <Hourglass /> В работу
                          </Button>
                        )}
                        {["new", "in_review"].includes(r.status) && (
                          <Button size="sm" variant="forest" onClick={() => setAction({ request: r, status: "confirmed" })}>
                            <CalendarCheck /> Подтвердить
                          </Button>
                        )}
                        {r.status === "confirmed" && (
                          <>
                            <Button size="sm" variant="outline" onClick={() => setAction({ request: r, status: "confirmed" })}>
                              Перенести
                            </Button>
                            <Button size="sm" variant="forest" onClick={() => setAction({ request: r, status: "completed" })}>
                              <CheckCheck /> Состоялся
                            </Button>
                          </>
                        )}
                        {["new", "in_review", "confirmed"].includes(r.status) && (
                          <Button size="sm" variant="ghost" className="text-danger hover:bg-danger-soft" onClick={() => setAction({ request: r, status: "rejected" })}>
                            <XCircle /> Отклонить
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col items-center justify-between gap-3 border-t border-line px-4 py-3 sm:flex-row">
            <p className="text-xs text-muted">Всего: {data.meta.total}</p>
            <Pagination page={page} lastPage={data.meta.last_page} onChange={setPage} />
          </div>
        </div>
      )}
      <ActionDialog action={action} onClose={() => setAction(null)} />
    </div>
  );
}
