"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, Heart, History, Settings, UserRound } from "lucide-react";
import { RequireRole } from "@/components/shared/require-role";
import { Avatar } from "@/components/ui/misc";
import { useAuthStore } from "@/stores/auth-store";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/account", label: "Профиль", icon: UserRound },
  { href: "/account/favorites", label: "Избранное", icon: Heart },
  { href: "/account/requests", label: "Мои заявки", icon: CalendarCheck },
  { href: "/account/history", label: "История просмотров", icon: History },
  { href: "/account/settings", label: "Настройки", icon: Settings },
];

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  return (
    <RequireRole>
      <div className="container-page pb-10 pt-8 lg:pt-12">
        <div className="flex items-center gap-4 border-b border-line pb-8">
          {user && <Avatar src={user.avatar_url} name={user.name} className="size-16 text-lg" />}
          <div className="min-w-0">
            <p className="eyebrow">Личный кабинет</p>
            <h1 className="display mt-1 truncate text-[2rem] leading-tight sm:text-[2.4rem]">{user?.name}</h1>
          </div>
        </div>
        <div className="mt-8 grid gap-8 lg:grid-cols-[240px_1fr]">
          <nav className="scrollbar-none -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0" aria-label="Разделы кабинета">
            {TABS.map((t) => {
              const active = t.href === "/account" ? pathname === "/account" : pathname.startsWith(t.href);
              return (
                <Link
                  key={t.href}
                  href={t.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex shrink-0 items-center gap-3 rounded-sm px-3.5 py-2.5 text-sm font-medium transition-colors",
                    active ? "bg-ink text-white" : "text-ink-soft hover:bg-sand",
                  )}
                >
                  <t.icon className="size-4" aria-hidden /> {t.label}
                </Link>
              );
            })}
          </nav>
          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </RequireRole>
  );
}
