"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { CalendarCheck, CalendarClock, MessageSquareQuote, Phone, Star, XCircle } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { SmartImage } from "@/components/shared/smart-image";
import { EmptyState, ErrorState, Pagination } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/input";
import { Badge, Skeleton } from "@/components/ui/misc";
import { errorMessage } from "@/lib/api";
import { REQUEST_STATUS } from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { requestService, reviewService } from "@/services";
import type { ViewingRequest } from "@/types";

const FILTERS = [
  { v: "", l: "Все" },
  { v: "new,in_review", l: "Ожидают" },
  { v: "confirmed", l: "Подтверждены" },
  { v: "completed", l: "Состоялись" },
  { v: "rejected,cancelled", l: "Отменены" },
];

function ReviewDialog({ request }: { request: ViewingRequest }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  const mutation = useMutation({
    mutationFn: () => reviewService.create({ realtor_id: request.realtor.id, rating, text }),
    onSuccess: () => {
      toast.success("Спасибо за отзыв!", { description: "Он появится на сайте после проверки" });
      setOpen(false);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <MessageSquareQuote /> Оставить отзыв
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Отзыв о риелторе</DialogTitle>
          <DialogDescription>{request.realtor.name}</DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-5">
          <div className="flex gap-1" role="radiogroup" aria-label="Оценка">
            {[1, 2, 3, 4, 5].map((s) => (
              <button key={s} type="button" role="radio" aria-checked={rating === s} aria-label={`${s} из 5`} onClick={() => setRating(s)}>
                <Star className={cn("size-7 transition", s <= rating ? "fill-gold text-gold" : "text-sand-deep")} />
              </button>
            ))}
          </div>
          <Field label="Ваш отзыв" htmlFor="rv-text" hint="Минимум 10 символов">
            <Textarea id="rv-text" value={text} onChange={(e) => setText(e.target.value)} rows={4} />
          </Field>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Отмена
          </Button>
          <Button loading={mutation.isPending} disabled={text.trim().length < 10} onClick={() => mutation.mutate()}>
            Отправить
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RequestCard({ r }: { r: ViewingRequest }) {
  const queryClient = useQueryClient();
  const cancel = useMutation({
    mutationFn: () => requestService.cancel(r.id),
    onSuccess: () => {
      toast.success("Заявка отменена");
      queryClient.invalidateQueries({ queryKey: ["requests"] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const status = REQUEST_STATUS[r.status];
  const cancellable = ["new", "in_review", "confirmed"].includes(r.status);

  return (
    <article className="grid overflow-hidden rounded-md bg-surface shadow-soft sm:grid-cols-[180px_1fr]">
      <Link href={`/properties/${r.property.id}`} className="relative block aspect-[16/9] bg-sand sm:aspect-auto">
        <SmartImage src={r.property.cover_url} alt={r.property.title} sizes="180px" />
      </Link>
      <div className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <Link href={`/properties/${r.property.id}`} className="font-semibold hover:text-forest">
              {r.property.title}
            </Link>
            <p className="mt-0.5 text-[13px] text-muted">{r.property.address}</p>
          </div>
          <Badge tone={status.tone} dot>
            {status.label}
          </Badge>
        </div>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-muted">Желаемое время</dt>
            <dd className="mt-0.5 font-medium">
              {formatDate(r.preferred_date, { day: "numeric", month: "short" })}, {r.preferred_time}
            </dd>
          </div>
          {r.scheduled_at && (
            <div>
              <dt className="text-xs text-muted">Назначено</dt>
              <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-forest">
                <CalendarClock className="size-4" aria-hidden /> {formatDateTime(r.scheduled_at)}
              </dd>
            </div>
          )}
          <div>
            <dt className="text-xs text-muted">Риелтор</dt>
            <dd className="mt-0.5 font-medium">{r.realtor.name}</dd>
          </div>
        </dl>
        {r.realtor_comment && <p className="mt-4 rounded-sm bg-canvas px-3 py-2 text-sm text-ink-soft">«{r.realtor_comment}» — риелтор</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="mr-auto text-xs text-muted">Создана {formatDateTime(r.created_at)}</span>
          {r.realtor.phone && r.status === "confirmed" && (
            <Button asChild variant="ghost" size="sm">
              <a href={`tel:${r.realtor.phone.replace(/[^\d+]/g, "")}`}>
                <Phone /> Позвонить
              </a>
            </Button>
          )}
          {r.status === "completed" && <ReviewDialog request={r} />}
          {cancellable && (
            <ConfirmDialog
              title="Отменить заявку?"
              description="Риелтор получит уведомление об отмене. Вы сможете отправить новую заявку позже."
              confirmLabel="Отменить заявку"
              destructive
              onConfirm={() => cancel.mutateAsync()}
              trigger={
                <Button variant="outline" size="sm">
                  <XCircle /> Отменить
                </Button>
              }
            />
          )}
        </div>
      </div>
    </article>
  );
}

export default function AccountRequestsPage() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["requests", "mine", status, page],
    queryFn: () => requestService.list({ scope: "mine", status, page, per_page: 10 }),
  });

  return (
    <div>
      <div className="scrollbar-none -mx-4 mb-6 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {FILTERS.map((f) => (
          <button
            key={f.v}
            onClick={() => {
              setStatus(f.v);
              setPage(1);
            }}
            aria-pressed={status === f.v}
            className={cn("h-9 shrink-0 rounded-sm border px-3.5 text-[13px] font-semibold transition", status === f.v ? "border-ink bg-ink text-white" : "border-line bg-surface hover:border-ink")}
          >
            {f.l}
          </button>
        ))}
      </div>
      {error ? (
        <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />
      ) : isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-md" />
          ))}
        </div>
      ) : !data?.data.length ? (
        <EmptyState icon={CalendarCheck} title="Заявок пока нет" description="Выберите объект в каталоге и запишитесь на просмотр — статус заявки появится здесь." action={{ label: "Перейти в каталог", href: "/catalog" }} />
      ) : (
        <>
          <div className="space-y-4">
            {data.data.map((r) => (
              <RequestCard key={r.id} r={r} />
            ))}
          </div>
          <Pagination className="mt-8" page={page} lastPage={data.meta.last_page} onChange={setPage} />
        </>
      )}
    </div>
  );
}
