"use client";

import { BarList, DailyAreaChart, DailyBarChart, RegistrationsChart, SERIES } from "@/components/dashboard/charts";
import { Panel } from "@/components/dashboard/shell";
import { PROPERTY_STATUS, REQUEST_STATUS } from "@/lib/constants";
import type { AdminStatistics } from "@/types";

export function AdminCharts({ data, full = false }: { data: AdminStatistics; full?: boolean }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="Динамика регистраций · 6 месяцев">
        <RegistrationsChart data={data.registrations} />
      </Panel>
      <Panel title="Просмотры объектов · 30 дней">
        <DailyAreaChart data={data.activity} dataKey="views" name="Просмотры" height={260} />
      </Panel>
      <Panel title="Популярные категории" action={<span className="text-xs text-muted">по просмотрам</span>}>
        <BarList items={data.categories.map((c) => ({ label: c.name, value: c.views, hint: `${c.properties} об.` }))} unit="просм." />
      </Panel>
      <Panel title="Популярные районы" action={<span className="text-xs text-muted">по просмотрам</span>}>
        <BarList items={data.districts.map((d) => ({ label: d.name, value: d.views, hint: `${d.properties} об. · ${d.requests} заяв.` }))} color={SERIES[1]} unit="просм." />
      </Panel>
      {full && (
        <>
          <Panel title="Заявки на просмотр · 30 дней">
            <DailyBarChart data={data.activity} dataKey="requests" name="Заявки" height={240} />
          </Panel>
          <Panel title="Заявки по статусам">
            <BarList items={data.request_statuses.map((s) => ({ label: REQUEST_STATUS[s.status].label, value: s.count }))} color={SERIES[2]} unit="шт." />
          </Panel>
          <Panel title="Объекты по статусам">
            <BarList items={data.property_statuses.map((s) => ({ label: PROPERTY_STATUS[s.status].label, value: s.count }))} unit="шт." />
          </Panel>
          <Panel title="Активные объявления по типу сделки">
            <BarList items={data.deal_split.map((s) => ({ label: s.deal_type === "sale" ? "Продажа" : "Аренда", value: s.count }))} color={SERIES[1]} unit="шт." />
          </Panel>
        </>
      )}
    </div>
  );
}
