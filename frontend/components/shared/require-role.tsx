"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { ForbiddenView } from "@/components/shared/forbidden-view";
import type { Role } from "@/types";

/**
 * Клиентская защита разделов. Реальная проверка прав выполняется на сервере (PHP middleware),
 * здесь — только удобная навигация: редирект на вход или экран 403.
 */
export function RequireRole({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { user, initializing, signedOut } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!initializing && !user && !signedOut) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [initializing, user, signedOut, router, pathname]);

  if (initializing || !user) {
    return (
      <div className="grid min-h-[50vh] place-items-center" aria-live="polite">
        <Loader2 className="size-6 animate-spin text-forest" aria-label="Загрузка" />
      </div>
    );
  }
  if (roles && !roles.includes(user.role)) {
    return <ForbiddenView />;
  }
  return <>{children}</>;
}
