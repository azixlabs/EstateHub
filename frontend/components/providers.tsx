"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Toaster } from "sonner";
import { syncFavorites } from "@/hooks/use-auth";
import { authService } from "@/services";
import { useAuthStore } from "@/stores/auth-store";
import { errorStatus } from "@/lib/api";

function AuthBootstrap() {
  const setSession = useAuthStore((s) => s.setSession);
  useEffect(() => {
    let cancelled = false;
    authService
      .me()
      .then(async ({ user, csrf_token }) => {
        if (cancelled) return;
        setSession(user, csrf_token);
        if (user) await syncFavorites();
      })
      .catch(() => !cancelled && setSession(null, null));
    return () => {
      cancelled = true;
    };
  }, [setSession]);
  return null;
}

/** После выхода и перехода на другую страницу защищённые разделы снова перенаправляют на /login. */
function SignedOutReset() {
  const pathname = usePathname();
  useEffect(() => {
    if (useAuthStore.getState().signedOut) useAuthStore.setState({ signedOut: false });
  }, [pathname]);
  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            retry: (count, error) => {
              const status = errorStatus(error);
              if (status && status >= 400 && status < 500) return false;
              return count < 2;
            },
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={client}>
      <AuthBootstrap />
      <SignedOutReset />
      {children}
      <Toaster
        position="bottom-right"
        toastOptions={{
          classNames: {
            toast: "!rounded-md !border-line !bg-surface !text-ink !shadow-lift !font-sans",
            description: "!text-muted",
            success: "[&_[data-icon]]:!text-forest",
            error: "[&_[data-icon]]:!text-danger",
          },
        }}
      />
    </QueryClientProvider>
  );
}
