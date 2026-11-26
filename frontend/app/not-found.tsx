import Link from "next/link";
import { Compass } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="container-page flex h-[72px] items-center">
        <Logo />
      </div>
      <main id="main" className="container-page flex flex-1 flex-col items-center justify-center py-20 text-center">
        <p className="display text-[6rem] leading-none text-gold sm:text-[8rem]">404</p>
        <div className="mt-4 flex items-center gap-2">
          <Compass className="size-5 text-forest" aria-hidden />
          <h1 className="text-xl font-semibold">Страница не найдена</h1>
        </div>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">Возможно, объявление снято с публикации или ссылка устарела. Загляните в каталог — там много актуальных предложений.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/catalog">Открыть каталог</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">На главную</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
