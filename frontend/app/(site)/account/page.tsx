"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CalendarCheck, Heart, History } from "lucide-react";
import { ProfileForm } from "@/components/forms/profile-form";
import { useFavorites } from "@/hooks/use-favorites";
import { requestService } from "@/services";

export default function AccountProfilePage() {
  const { count } = useFavorites();
  const { data: active } = useQuery({ queryKey: ["requests", "mine", "active"], queryFn: () => requestService.list({ scope: "mine", status: "new,in_review,confirmed", per_page: 1 }) });
  const stats = [
    { href: "/account/favorites", icon: Heart, label: "В избранном", value: count },
    { href: "/account/requests", icon: CalendarCheck, label: "Активные заявки", value: active?.meta.total ?? "—" },
    { href: "/account/history", icon: History, label: "История", value: "→" },
  ];
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        {stats.map((s) => (
          <Link key={s.href} href={s.href} className="group flex items-center gap-4 rounded-md bg-surface p-5 shadow-soft transition hover:shadow-lift">
            <span className="grid size-11 place-items-center rounded-full bg-forest-soft text-forest">
              <s.icon className="size-5" aria-hidden />
            </span>
            <span>
              <span className="block text-2xl font-bold leading-none">{s.value}</span>
              <span className="mt-1 block text-xs text-muted">{s.label}</span>
            </span>
          </Link>
        ))}
      </div>
      <ProfileForm />
    </div>
  );
}
