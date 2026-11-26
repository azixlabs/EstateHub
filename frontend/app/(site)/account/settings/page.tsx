"use client";

import { LogOut, ShieldCheck } from "lucide-react";
import { PasswordForm } from "@/components/forms/profile-form";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { formatDate, formatDateTime } from "@/lib/format";

export default function AccountSettingsPage() {
  const { user, logout } = useAuth();
  return (
    <div className="space-y-6">
      <PasswordForm />
      <div className="rounded-md bg-surface p-6 shadow-soft">
        <h2 className="text-lg font-semibold">Аккаунт</h2>
        <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-muted">Роль</dt>
            <dd className="mt-1 flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="size-4 text-forest" aria-hidden /> {user?.role_name}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Дата регистрации</dt>
            <dd className="mt-1 font-semibold">{formatDate(user?.created_at)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Последний вход</dt>
            <dd className="mt-1 font-semibold">{formatDateTime(user?.last_login_at)}</dd>
          </div>
        </dl>
        <Button variant="outline" className="mt-6" onClick={() => logout()}>
          <LogOut /> Выйти из аккаунта
        </Button>
      </div>
    </div>
  );
}
