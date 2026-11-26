"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="container-page flex min-h-[70vh] flex-col items-center justify-center py-20 text-center">
      <AlertTriangle className="size-10 text-danger" strokeWidth={1.4} aria-hidden />
      <h1 className="mt-4 text-2xl font-semibold">Что-то пошло не так</h1>
      <p className="mt-2 max-w-md text-sm text-muted">Произошла непредвиденная ошибка. Попробуйте обновить страницу — если проблема повторится, сообщите администратору.</p>
      <div className="mt-8 flex gap-3">
        <Button onClick={reset}>
          <RotateCcw /> Повторить
        </Button>
        <Button asChild variant="outline">
          <Link href="/">На главную</Link>
        </Button>
      </div>
    </main>
  );
}
