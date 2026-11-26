"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { BarList, DailyAreaChart, DailyBarChart, SERIES } from "@/components/dashboard/charts";
import { Panel, PageTitle } from "@/components/dashboard/shell";
import { ErrorState } from "@/components/shared/states";
import { Skeleton } from "@/components/ui/misc";
import { errorMessage } from "@/lib/api";
import { PROPERTY_STATUS } from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import { realtorService } from "@/services";

export default function RealtorAnalyticsPage() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["realtor-stats"], queryFn: realtorService.statistics });
  if (error) return <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />;
  if (isLoading || !data)
    return (
      <div className="grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-72 rounded-md" />
        ))}
      </div>
    );

  const t = data.totals;
  const views30 = data.activity.reduce((s, d) => s + d.views, 0);
  const requests30 = data.activity.reduce((s, d) => s + d.requests, 0);
  const conversion = views30 ? ((requests30 / views30) * 100).toFixed(1).replace(".", ",") : "0";

  return (
    <>
      <PageTitle title="Аналитика" description="Показатели ваших объявлений по данным платформы" />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { l: "Просмотров за 30 дней", v: formatNumber(views30) },
          { l: "Заявок за 30 дней", v: requests30 },
          { l: "Конверсия просмотров в заявки", v: `${conversion}%` },
          { l: "Добавлений в избранное", v: t.favorites_total },
        ].map((s) => (
          <div key={s.l} className="rounded-md bg-surface p-5 shadow-soft">
            <p className="text-[13px] text-muted">{s.l}</p>
            <p className="mt-2 text-[1.9rem] font-bold leading-none">{s.v}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Просмотры по дням">
          <DailyAreaChart data={data.activity} dataKey="views" name="Просмотры" color={SERIES[0]} />
        </Panel>
        <Panel title="Заявки по дням">
          <DailyBarChart data={data.activity} dataKey="requests" name="Заявки" color={SERIES[1]} height={240} />
        </Panel>
        <Panel title="Самые просматриваемые объекты">
          {data.top_properties.length ? (
            <BarList
              items={data.top_properties.map((p) => ({ label: p.title, value: p.views, hint: `${p.requests} заявок · ${p.favorites} в избр.` }))}
              unit="просм."
            />
          ) : (
            <p className="text-sm text-muted">Нет данных</p>
          )}
          <Link href="/realtor/properties" className="mt-5 inline-block text-xs font-semibold text-forest hover:underline">
            Перейти к объявлениям
          </Link>
        </Panel>
        <Panel title="Объявления по статусам">
          <BarList items={data.status_breakdown.map((s) => ({ label: PROPERTY_STATUS[s.status].label, value: s.count }))} color={SERIES[2]} unit="шт." />
        </Panel>
      </div>
    </>
  );
}
