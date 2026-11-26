"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Heart, LayoutDashboard, LogOut, Menu, Settings, User as UserIcon, CalendarCheck } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { NotificationsBell } from "@/components/layout/notifications-bell";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTitle, DialogTrigger, SheetContent } from "@/components/ui/dialog";
import { Avatar, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/misc";
import { homeForRole, useAuth } from "@/hooks/use-auth";
import { useFavorites } from "@/hooks/use-favorites";
import { cn } from "@/lib/utils";

export const NAV = [
  { href: "/", label: "Главная" },
  { href: "/catalog?deal=sale", label: "Купить", match: "sale" },
  { href: "/catalog?deal=rent", label: "Арендовать", match: "rent" },
  { href: "/catalog", label: "Каталог" },
  { href: "/realtors", label: "Риелторы" },
  { href: "/about", label: "О компании" },
];

function useActive() {
  const pathname = usePathname();
  const deal = useSearchParams().get("deal");
  return (item: (typeof NAV)[number]) => {
    if (item.href === "/") return pathname === "/";
    if (item.match) return pathname === "/catalog" && deal === item.match;
    if (item.href === "/catalog") return pathname === "/catalog" && !deal;
    return pathname.startsWith(item.href);
  };
}

function FavoritesLink({ className }: { className?: string }) {
  const { count } = useFavorites();
  return (
    <Link
      href="/favorites"
      className={cn("relative grid size-10 place-items-center rounded-sm text-ink transition hover:bg-sand", className)}
      aria-label={`Избранное: ${count}`}
    >
      <Heart className="size-[19px]" strokeWidth={1.8} />
      {count > 0 && (
        <span className="absolute right-1 top-1 grid min-w-[17px] place-items-center rounded-full bg-gold px-1 text-[10px] font-bold leading-[17px] text-ink">{count}</span>
      )}
    </Link>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  if (!user) return null;
  const home = homeForRole(user.role);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2 rounded-sm p-1 pr-2 transition hover:bg-sand" aria-label="Меню пользователя">
        <Avatar src={user.avatar_url} name={user.name} className="size-8 text-sm" />
        <span className="hidden max-w-28 truncate text-sm font-semibold xl:block">{user.name.split(" ")[0]}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>
          <span className="block font-semibold text-ink">{user.name}</span>
          {user.email}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {user.role !== "user" && (
          <DropdownMenuItem asChild>
            <Link href={home}>
              <LayoutDashboard /> {user.role === "admin" ? "Панель администратора" : "Кабинет риелтора"}
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem asChild>
          <Link href="/account">
            <UserIcon /> Личный кабинет
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/account/requests">
            <CalendarCheck /> Мои заявки
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/account/settings">
            <Settings /> Настройки
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive onSelect={() => logout()}>
          <LogOut /> Выйти
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Header() {
  const isActive = useActive();
  const { user, initializing, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className={cn("sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-300", scrolled ? "border-line bg-canvas/92 backdrop-blur-md" : "border-transparent bg-canvas")}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-sm focus:bg-ink focus:px-3 focus:py-2 focus:text-white">
        Перейти к содержанию
      </a>
      <div className="container-page flex h-[72px] items-center gap-6">
        <Logo />
        <nav className="ml-6 hidden items-center gap-1 lg:flex" aria-label="Основная навигация">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative rounded-sm px-3 py-2 text-[14px] font-medium text-ink-soft transition-colors hover:text-ink",
                isActive(item) && "text-ink after:absolute after:inset-x-3 after:-bottom-px after:h-[1.5px] after:bg-gold",
              )}
              aria-current={isActive(item) ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <FavoritesLink />
          {user && <NotificationsBell />}
          {initializing ? (
            <div className="skeleton ml-1 hidden h-9 w-24 sm:block" />
          ) : user ? (
            <div className="hidden sm:block">
              <UserMenu />
            </div>
          ) : (
            <Button asChild size="sm" className="ml-1 hidden sm:inline-flex">
              <Link href="/login">Войти</Link>
            </Button>
          )}

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Открыть меню">
                <Menu className="!size-5" />
              </Button>
            </DialogTrigger>
            <SheetContent side="right" aria-describedby={undefined}>
              <DialogTitle className="sr-only">Меню</DialogTitle>
              <div className="flex h-[72px] items-center border-b border-line px-5">
                <Logo />
              </div>
              <nav className="flex flex-col px-3 py-4" aria-label="Мобильная навигация">
                {NAV.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn("flex items-center justify-between rounded-sm px-3 py-3.5 text-[17px] font-medium", isActive(item) ? "bg-sand text-ink" : "text-ink-soft")}
                  >
                    {item.label}
                  </Link>
                ))}
                <Link href="/favorites" className="flex items-center justify-between rounded-sm px-3 py-3.5 text-[17px] font-medium text-ink-soft">
                  Избранное
                </Link>
              </nav>
              <div className="mt-auto border-t border-line p-5">
                {user ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <Avatar src={user.avatar_url} name={user.name} />
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{user.name}</p>
                        <p className="truncate text-xs text-muted">{user.email}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Button asChild variant="outline" size="sm">
                        <Link href={homeForRole(user.role)}>Кабинет</Link>
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => logout()}>
                        <LogOut /> Выйти
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Button asChild variant="outline">
                      <Link href="/register">Регистрация</Link>
                    </Button>
                    <Button asChild>
                      <Link href="/login">Войти</Link>
                    </Button>
                  </div>
                )}
              </div>
            </SheetContent>
          </Dialog>
        </div>
      </div>
    </header>
  );
}
