"use client";

import { useQuery } from "@tanstack/react-query";
import { BarChart3, Building2, CalendarDays, ClipboardList, LayoutDashboard, PlusSquare, UserCog } from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/dashboard/shell";
import { requestService } from "@/services";
import { useAuthStore } from "@/stores/auth-store";

export default function RealtorLayout({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const { data } = useQuery({
    queryKey: ["requests", "realtor", "new-count"],
    queryFn: () => requestService.list({ status: "new", per_page: 1 }),
    enabled: user?.role === "realtor",
    refetchInterval: 60_000,
  });
  const items: NavItem[] = [
    { href: "/realtor", label: "Обзор", icon: LayoutDashboard, exact: true },
    { href: "/realtor/properties", label: "Мои объявления", icon: Building2, exact: true },
    { href: "/realtor/properties/new", label: "Новое объявление", icon: PlusSquare },
    { href: "/realtor/requests", label: "Заявки клиентов", icon: ClipboardList, badge: data?.meta.total },
    { href: "/realtor/calendar", label: "Календарь просмотров", icon: CalendarDays },
    { href: "/realtor/analytics", label: "Аналитика", icon: BarChart3 },
    { href: "/realtor/profile", label: "Профиль", icon: UserCog },
  ];
  return (
    <DashboardShell roles={["realtor", "admin"]} title="Кабинет риелтора" items={items}>
      {children}
    </DashboardShell>
  );
}
