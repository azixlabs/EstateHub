"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Building2, CheckCircle2, ClipboardList, Eye, KeyRound, ShieldCheck, UserCheck, Users } from "lucide-react";
import { AdminCharts } from "@/components/dashboard/admin-stats";
import { PageTitle, StatCard } from "@/components/dashboard/shell";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/misc";
import { errorMessage } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import { adminService } from "@/services";

export default function AdminDashboard() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin-stats"], queryFn: adminService.statistics });
  if (error) return <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />;
  const t = data?.totals;
  return (
    <>
      <PageTitle
        title="Обзор платформы"
        description="Ключевые показатели EstateHub по данным базы"
        action={
          t?.properties_moderation ? (
            <Button asChild variant="forest">
              <Link href="/admin/moderation">
                <ShieldCheck /> На модерации: {t.properties_moderation} <ArrowRight />
              </Link>
            </Button>
          ) : null
        }
      />
      {isLoading || !data || !t ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-md" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard accent icon={Users} label="Пользователей" value={t.users_total} hint={`+${t.new_users_30d} за 30 дней · ${t.blocked_total} заблокировано`} />
            <StatCard icon={UserCheck} label="Риелторов" value={t.realtors_total} hint={`${t.visitors_total} посетителей`} />
            <StatCard icon={Building2} label="Объектов" value={t.properties_total} hint={`${t.properties_moderation} на модерации`} />
            <StatCard icon={CheckCircle2} label="Активные объявления" value={t.properties_active} hint="опубликованы и забронированы" />
            <StatCard icon={KeyRound} label="Продано" value={t.properties_sold} hint={`сдано в аренду: ${t.properties_rented}`} />
            <StatCard icon={ClipboardList} label="Заявок" value={t.requests_total} hint={`${t.requests_new} новых · ${t.requests_confirmed} подтв.`} />
            <StatCard icon={CheckCircle2} label="Просмотры состоялись" value={t.requests_completed} />
            <StatCard icon={Eye} label="Просмотров объектов" value={formatNumber(t.views_total)} />
          </div>
          <div className="mt-6">
            <AdminCharts data={data} />
          </div>
        </>
      )}
    </>
  );
}
