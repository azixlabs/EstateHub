"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Clock, Phone } from "lucide-react";
import { Panel, PageTitle } from "@/components/dashboard/shell";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Badge, Skeleton } from "@/components/ui/misc";
import { errorMessage } from "@/lib/api";
import { REQUEST_STATUS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { requestService } from "@/services";
import type { ViewingRequest } from "@/types";

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

function iso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function eventDate(r: ViewingRequest) {
  return r.scheduled_at ? r.scheduled_at.slice(0, 10) : r.preferred_date;
}
function eventTime(r: ViewingRequest) {
  return r.scheduled_at ? r.scheduled_at.slice(11, 16) : r.preferred_time;
}

export default function CalendarPage() {
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selected, setSelected] = useState(iso(new Date()));

  const from = iso(cursor);
  const to = iso(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0));
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["requests", "calendar", from],
    queryFn: () => requestService.list({ from, to, status: "new,in_review,confirmed,completed", per_page: 100, order: "schedule" }),
  });

  const byDay = useMemo(() => {
    const map: Record<string, ViewingRequest[]> = {};
    (data?.data ?? []).forEach((r) => {
      (map[eventDate(r)] ??= []).push(r);
    });
    Object.values(map).forEach((list) => list.sort((a, b) => eventTime(a).localeCompare(eventTime(b))));
    return map;
  }, [data]);

  const cells = useMemo(() => {
    const first = new Date(cursor);
    const offset = (first.getDay() + 6) % 7;
    const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset);
    return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  }, [cursor]);

  const today = iso(new Date());
  const dayEvents = byDay[selected] ?? [];

  return (
    <>
      <PageTitle title="Календарь просмотров" description="Подтверждённые встречи и желаемые даты клиентов" />
      {error ? (
        <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
          <Panel>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold capitalize">{cursor.toLocaleDateString("ru-RU", { month: "long", year: "numeric" })}</h2>
              <div className="flex gap-1">
                <Button variant="outline" size="icon-sm" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))} aria-label="Предыдущий месяц">
                  <ChevronLeft />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const d = new Date();
                    setCursor(new Date(d.getFullYear(), d.getMonth(), 1));
                    setSelected(iso(d));
                  }}
                >
                  Сегодня
                </Button>
                <Button variant="outline" size="icon-sm" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))} aria-label="Следующий месяц">
                  <ChevronRight />
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-px overflow-hidden rounded-sm bg-line text-sm">
              {WEEKDAYS.map((d) => (
                <div key={d} className="bg-canvas py-2 text-center text-xs font-semibold text-muted">
                  {d}
                </div>
              ))}
              {cells.map((d) => {
                const key = iso(d);
                const events = byDay[key] ?? [];
                const inMonth = d.getMonth() === cursor.getMonth();
                const confirmed = events.filter((e) => e.status === "confirmed").length;
                return (
                  <button
                    key={key}
                    onClick={() => setSelected(key)}
                    aria-pressed={selected === key}
                    aria-label={`${d.toLocaleDateString("ru-RU", { day: "numeric", month: "long" })}: ${events.length} событий`}
                    className={cn("flex min-h-[72px] flex-col items-start gap-1 bg-surface p-1.5 text-left transition hover:bg-canvas sm:min-h-[92px] sm:p-2", !inMonth && "bg-canvas/60 text-muted/60", selected === key && "ring-2 ring-inset ring-forest")}
                  >
                    <span className={cn("grid size-6 place-items-center rounded-full text-xs font-semibold", key === today && "bg-ink text-white")}>{d.getDate()}</span>
                    {isLoading ? null : (
                      <>
                        {confirmed > 0 && <span className="w-full truncate rounded-xs bg-forest-soft px-1 text-[10px] font-semibold text-forest sm:text-[11px]">{confirmed} подтв.</span>}
                        {events.length - confirmed > 0 && <span className="w-full truncate rounded-xs bg-gold-soft px-1 text-[10px] font-semibold text-[#86683f] sm:text-[11px]">{events.length - confirmed} др.</span>}
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </Panel>
          <Panel title={new Date(selected + "T00:00:00").toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" })}>
            {isLoading ? (
              <Skeleton className="h-40" />
            ) : dayEvents.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted">На этот день просмотров нет</p>
            ) : (
              <ul className="space-y-3">
                {dayEvents.map((r) => (
                  <li key={r.id} className="rounded-sm border border-line p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-sm font-bold">
                        <Clock className="size-4 text-gold" aria-hidden /> {eventTime(r)}
                      </span>
                      <Badge tone={REQUEST_STATUS[r.status].tone}>{REQUEST_STATUS[r.status].label}</Badge>
                    </div>
                    <Link href={`/properties/${r.property.id}`} className="mt-2 block text-sm font-semibold hover:text-forest">
                      {r.property.title}
                    </Link>
                    <p className="text-xs text-muted">{r.property.address}</p>
                    <p className="mt-2 flex items-center gap-1.5 text-xs">
                      <Phone className="size-3 text-muted" aria-hidden /> {r.client_name}, {r.client_phone}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <Button asChild variant="ghost" size="sm" className="mt-4">
              <Link href="/realtor/requests">Управлять заявками</Link>
            </Button>
          </Panel>
        </div>
      )}
    </>
  );
}
