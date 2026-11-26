"use client";

import { useQuery } from "@tanstack/react-query";
import { AdminCharts } from "@/components/dashboard/admin-stats";
import { Panel, PageTitle } from "@/components/dashboard/shell";
import { ErrorState } from "@/components/shared/states";
import { Skeleton } from "@/components/ui/misc";
import { errorMessage } from "@/lib/api";
import { formatNumber, monthLabel } from "@/lib/format";
import { adminService } from "@/services";

export default function AdminStatisticsPage() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin-stats"], queryFn: adminService.statistics });
  if (error) return <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />;
  if (isLoading || !data) return <Skeleton className="h-[600px] rounded-md" />;
  return (
    <>
      <PageTitle title="Статистика" description="Все графики построены по данным MySQL в реальном времени" />
      <AdminCharts data={data} full />
      <Panel title="Регистрации по месяцам — таблица" className="mt-6">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-muted">
                <th className="py-2 font-medium">Месяц</th>
                <th className="py-2 text-right font-medium">Посетители</th>
                <th className="py-2 text-right font-medium">Риелторы</th>
                <th className="py-2 text-right font-medium">Всего</th>
              </tr>
            </thead>
            <tbody>
              {data.registrations.map((r) => (
                <tr key={r.month} className="border-b border-line/70 last:border-0">
                  <td className="py-2 capitalize">
                    {monthLabel(r.month)} {r.month.slice(0, 4)}
                  </td>
                  <td className="py-2 text-right tabular-nums">{r.visitors}</td>
                  <td className="py-2 text-right tabular-nums">{r.realtors}</td>
                  <td className="py-2 text-right font-semibold tabular-nums">{formatNumber(r.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
