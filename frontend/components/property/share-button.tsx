"use client";

import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** Web Share API на мобильных, копирование ссылки на десктопе. */
export function ShareButton({ title }: { title: string }) {
  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // пользователь закрыл системное меню — переходим к копированию
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Ссылка скопирована");
    } catch {
      toast.error("Не удалось скопировать ссылку");
    }
  }
  return (
    <Button variant="outline" size="icon" className="size-11" onClick={share} aria-label="Поделиться">
      <Share2 />
    </Button>
  );
}
