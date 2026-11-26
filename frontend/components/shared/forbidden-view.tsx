import Link from "next/link";
import { ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ForbiddenView() {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="display text-[5.5rem] leading-none text-gold sm:text-[7rem]">403</p>
      <div className="mt-4 flex items-center gap-2 text-forest">
        <ShieldX className="size-5" aria-hidden />
        <h1 className="text-xl font-semibold text-ink">Доступ ограничен</h1>
      </div>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
        У вашей учётной записи нет прав для просмотра этого раздела. Если вы считаете, что это ошибка, обратитесь к администратору агентства.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/">На главную</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/catalog">Перейти в каталог</Link>
        </Button>
      </div>
    </div>
  );
}
