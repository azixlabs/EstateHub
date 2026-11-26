"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Building2, CalendarCheck, CalendarClock, ClipboardList, Eye, Inbox, Plus } from "lucide-react";
import { DailyAreaChart } from "@/components/dashboard/charts";
import { Panel, PageTitle, StatCard } from "@/components/dashboard/shell";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Badge, Skeleton } from "@/components/ui/misc";
import { useAuthStore } from "@/stores/auth-store";
import { errorMessage } from "@/lib/api";
import { REQUEST_STATUS } from "@/lib/constants";
import { formatDate, formatDateTime, formatNumber, formatRelative } from "@/lib/format";
import { realtorService } from "@/services";

export default function RealtorDashboard() {
  const user = useAuthStore((s) => s.user);
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["realtor-stats"], queryFn: realtorService.statistics });

  if (error) return <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />;
  const t = data?.totals;

  return (
    <>
      <PageTitle
        title={`Добрый день, ${user?.name.split(" ")[0] ?? ""}`}
        description={`Сводка на ${formatDate(new Date().toISOString())}`}
        action={
          <Button asChild>
            <Link href="/realtor/properties/new">
              <Plus /> Новое объявление
            </Link>
          </Button>
        }
      />
      {isLoading || !data || !t ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-md" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard accent icon={Building2} label="Объявлений" value={t.properties_total} hint={`${t.properties_moderation} на модерации`} />
            <StatCard icon={CalendarCheck} label="Активные объекты" value={t.properties_active} hint="опубликованы и забронированы" />
            <StatCard icon={Eye} label="Просмотров" value={formatNumber(t.views_total)} hint={`${formatNumber(t.views_30d)} за 30 дней`} />
            <StatCard icon={Inbox} label="Новые заявки" value={t.requests_new} hint={`${t.requests_in_review} на рассмотрении`} />
            <StatCard icon={CalendarClock} label="Подтверждённые просмотры" value={t.requests_confirmed} hint={`${t.requests_completed} состоялось`} />
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <Panel
              title="Просмотры объявлений за 30 дней"
              action={
                <Link href="/realtor/analytics" className="text-xs font-semibold text-forest hover:underline">
                  Подробная аналитика
                </Link>
              }
            >
              <DailyAreaChart data={data.activity} dataKey="views" name="Просмотры" height={260} />
            </Panel>
            <Panel title="Ближайшие встречи">
              {data.upcoming.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted">Подтверждённых просмотров пока нет</p>
              ) : (
                <ul className="space-y-3">
                  {data.upcoming.map((r) => (
                    <li key={r.id} className="flex gap-4 rounded-sm border border-line p-3">
                      <div className="w-14 shrink-0 rounded-xs bg-forest-soft py-1.5 text-center text-forest">
                        <p className="text-lg font-bold leading-none">{new Date(r.scheduled_at!.replace(" ", "T")).getDate()}</p>
                        <p className="mt-0.5 text-[10px] font-semibold uppercase">{formatDate(r.scheduled_at, { month: "short" }).replace(".", "")}</p>
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{r.property.title}</p>
                        <p className="text-xs text-muted">
                          {formatDateTime(r.scheduled_at)} · {r.client_name}
                        </p>
                        <p className="text-xs text-muted">{r.client_phone}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <Panel
            className="mt-6"
            title="Последние заявки"
            action={
              <Button asChild variant="ghost" size="sm">
                <Link href="/realtor/requests">
                  Все заявки <ArrowRight />
                </Link>
              </Button>
            }
          >
            {data.latest_requests.length === 0 ? (
              <div className="flex flex-col items-center py-10 text-sm text-muted">
                <ClipboardList className="mb-2 size-6" aria-hidden /> Заявок пока нет
              </div>
            ) : (
              <div className="-mx-5 overflow-x-auto sm:-mx-6">
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-xs text-muted">
                      <th className="px-5 py-2 font-medium sm:px-6">Клиент</th>
                      <th className="px-3 py-2 font-medium">Объект</th>
                      <th className="px-3 py-2 font-medium">Желаемое время</th>
                      <th className="px-3 py-2 font-medium">Статус</th>
                      <th className="px-5 py-2 text-right font-medium sm:px-6">Создана</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.latest_requests.map((r) => (
                      <tr key={r.id} className="border-b border-line/70 last:border-0">
                        <td className="px-5 py-3 sm:px-6">
                          <p className="font-semibold">{r.client_name}</p>
                          <p className="text-xs text-muted">{r.client_phone}</p>
                        </td>
                        <td className="max-w-60 truncate px-3 py-3">{r.property.title}</td>
                        <td className="whitespace-nowrap px-3 py-3">
                          {formatDate(r.preferred_date, { day: "numeric", month: "short" })}, {r.preferred_time}
                        </td>
                        <td className="px-3 py-3">
                          <Badge tone={REQUEST_STATUS[r.status].tone}>{REQUEST_STATUS[r.status].label}</Badge>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-right text-xs text-muted sm:px-6">{formatRelative(r.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      )}
    </>
  );
}
