"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { ExternalLink, LogOut, Menu } from "lucide-react";
import { LogoMark } from "@/components/layout/logo";
import { NotificationsBell } from "@/components/layout/notifications-bell";
import { RequireRole } from "@/components/shared/require-role";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTitle, DialogTrigger, SheetContent } from "@/components/ui/dialog";
import { Avatar } from "@/components/ui/misc";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import type { Role } from "@/types";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  badge?: number;
}

function SidebarNav({ items, title, onNavigate }: { items: NavItem[]; title: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  return (
    <div className="flex h-full flex-col bg-ink text-white/75">
      <Link href="/" className="flex h-[72px] items-center gap-2.5 border-b border-white/10 px-6" onClick={onNavigate}>
        <LogoMark className="[&_rect]:fill-forest" />
        <span>
          <span className="block font-display text-lg font-semibold text-white">
            Estate<span className="text-gold">Hub</span>
          </span>
          <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">{title}</span>
        </span>
      </Link>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-5" aria-label={title}>
        {items.map((item) => {
          const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm font-medium transition-colors",
                active ? "bg-white/10 text-white before:absolute before:inset-y-2 before:left-0 before:w-[2px] before:bg-gold" : "hover:bg-white/5 hover:text-white",
              )}
            >
              <item.icon className="size-[18px]" strokeWidth={1.7} aria-hidden />
              <span className="flex-1">{item.label}</span>
              {!!item.badge && <span className="rounded-full bg-gold px-1.5 text-[11px] font-bold text-ink">{item.badge}</span>}
            </Link>
          );
        })}
      </nav>
      {user && (
        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            <Avatar src={user.avatar_url} name={user.name} className="size-9 text-xs" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user.name}</p>
              <p className="truncate text-xs text-white/45">{user.role_name}</p>
            </div>
            <button onClick={() => logout()} className="grid size-9 place-items-center rounded-sm text-white/60 hover:bg-white/10 hover:text-white" aria-label="Выйти">
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Каркас кабинета риелтора и панели администратора: боковое меню + верхняя панель. */
export function DashboardShell({ roles, title, items, children }: { roles: Role[]; title: string; items: NavItem[]; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <RequireRole roles={roles}>
      <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[260px_1fr]">
        <aside className="sticky top-0 hidden h-dvh lg:block">
          <SidebarNav items={items} title={title} />
        </aside>
        <div className="min-w-0">
          <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-canvas/92 px-4 backdrop-blur sm:px-6 lg:px-10">
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Открыть меню">
                  <Menu className="!size-5" />
                </Button>
              </DialogTrigger>
              <SheetContent side="left" className="w-[280px] [&>button]:text-white/70" aria-describedby={undefined}>
                <DialogTitle className="sr-only">{title}</DialogTitle>
                <SidebarNav items={items} title={title} onNavigate={() => setOpen(false)} />
              </SheetContent>
            </Dialog>
            <p className="text-sm font-semibold lg:hidden">{title}</p>
            <div className="ml-auto flex items-center gap-1">
              <Button asChild variant="ghost" size="sm">
                <Link href="/">
                  <ExternalLink /> <span className="hidden sm:inline">На сайт</span>
                </Link>
              </Button>
              <NotificationsBell />
            </div>
          </header>
          <main id="main" className="px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
            {children}
          </main>
        </div>
      </div>
    </RequireRole>
  );
}

export function PageTitle({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="display text-[2rem] leading-tight">{title}</h1>
        {description && <p className="mt-1.5 text-sm text-muted">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap gap-2">{action}</div>}
    </div>
  );
}

export function StatCard({ label, value, hint, icon: Icon, accent = false }: { label: string; value: ReactNode; hint?: ReactNode; icon: LucideIcon; accent?: boolean }) {
  return (
    <div className={cn("rounded-md p-5 shadow-soft", accent ? "bg-ink text-white" : "bg-surface")}>
      <div className="flex items-center justify-between">
        <p className={cn("text-[13px] font-medium", accent ? "text-white/65" : "text-muted")}>{label}</p>
        <Icon className={cn("size-[18px]", accent ? "text-gold" : "text-gold")} strokeWidth={1.7} aria-hidden />
      </div>
      <p className="mt-3 text-[2rem] font-bold leading-none tracking-tight">{value}</p>
      {hint && <p className={cn("mt-2 text-xs", accent ? "text-white/55" : "text-muted")}>{hint}</p>}
    </div>
  );
}

export function Panel({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-md bg-surface p-5 shadow-soft sm:p-6", className)}>
      {(title || action) && (
        <div className="mb-5 flex items-center justify-between gap-3">
          {title && <h2 className="text-[15px] font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
