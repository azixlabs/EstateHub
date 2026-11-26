"use client";

import { useQuery } from "@tanstack/react-query";
import { BarChart3, Building2, ClipboardList, FolderTree, LayoutDashboard, Map, MessageSquare, Settings, ShieldCheck, Star, UserCheck, Users } from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/dashboard/shell";
import { adminService } from "@/services";
import { useAuthStore } from "@/stores/auth-store";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const { data } = useQuery({ queryKey: ["admin-stats"], queryFn: adminService.statistics, enabled: user?.role === "admin", refetchInterval: 120_000 });
  const items: NavItem[] = [
    { href: "/admin", label: "Обзор", icon: LayoutDashboard, exact: true },
    { href: "/admin/users", label: "Пользователи", icon: Users },
    { href: "/admin/realtors", label: "Риелторы", icon: UserCheck },
    { href: "/admin/properties", label: "Объекты", icon: Building2 },
    { href: "/admin/moderation", label: "Модерация", icon: ShieldCheck, badge: data?.totals.properties_moderation },
    { href: "/admin/requests", label: "Заявки", icon: ClipboardList },
    { href: "/admin/categories", label: "Категории", icon: FolderTree },
    { href: "/admin/districts", label: "Районы", icon: Map },
    { href: "/admin/messages", label: "Обратная связь", icon: MessageSquare, badge: data?.totals.contacts_new },
    { href: "/admin/reviews", label: "Отзывы", icon: Star },
    { href: "/admin/statistics", label: "Статистика", icon: BarChart3 },
    { href: "/admin/settings", label: "Настройки", icon: Settings },
  ];
  return (
    <DashboardShell roles={["admin"]} title="Администрирование" items={items}>
      {children}
    </DashboardShell>
  );
}
