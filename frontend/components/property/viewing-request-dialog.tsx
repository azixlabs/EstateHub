"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { CalendarCheck, CheckCircle2, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { errorMessage, fieldErrors } from "@/lib/api";
import { todayIso } from "@/lib/format";
import { requestService } from "@/services";
import { useAuthStore } from "@/stores/auth-store";

const TIMES = Array.from({ length: 27 }, (_, i) => {
  const minutes = 8 * 60 + i * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
});

const schema = z
  .object({
    client_name: z.string().trim().min(2, "Укажите имя").max(120),
    client_phone: z
      .string()
      .trim()
      .refine((v) => v.replace(/\D/g, "").length >= 9 && v.replace(/\D/g, "").length <= 15, "Укажите номер в формате +996 XXX XXX XXX"),
    client_email: z.string().trim().email("Некорректный email"),
    preferred_date: z.string().min(1, "Выберите дату"),
    preferred_time: z.string().min(1, "Выберите время"),
    comment: z.string().max(1000, "Не более 1000 символов").optional(),
  })
  .refine((d) => d.preferred_date >= todayIso(), { path: ["preferred_date"], message: "Нельзя выбрать прошедшую дату" })
  .refine((d) => new Date(`${d.preferred_date}T${d.preferred_time}:00`).getTime() > Date.now(), { path: ["preferred_time"], message: "Это время уже прошло" });

type FormValues = z.infer<typeof schema>;

export function ViewingRequestDialog({ propertyId, propertyTitle, disabled, trigger }: { propertyId: number; propertyTitle: string; disabled?: boolean; trigger: ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const pathname = usePathname();
  const queryClient = useQueryClient();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { client_name: "", client_phone: "", client_email: "", preferred_date: todayIso(1), preferred_time: "11:00", comment: "" },
  });

  useEffect(() => {
    if (user && open) {
      form.reset({ ...form.getValues(), client_name: user.name, client_email: user.email, client_phone: user.phone ?? "" });
    }
  }, [user, open, form]);

  const mutation = useMutation({
    mutationFn: (values: FormValues) => requestService.create({ property_id: propertyId, ...values }),
    onSuccess: () => {
      setDone(true);
      toast.success("Заявка отправлена риелтору");
      queryClient.invalidateQueries({ queryKey: ["requests"] });
    },
    onError: (e) => {
      Object.entries(fieldErrors(e)).forEach(([k, v]) => form.setError(k as keyof FormValues, { message: v }));
      toast.error(errorMessage(e));
    },
  });

  const errors = form.formState.errors;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setDone(false);
      }}
    >
      <DialogTrigger asChild disabled={disabled}>
        {trigger}
      </DialogTrigger>
      <DialogContent aria-describedby="vr-desc">
        {!user ? (
          <>
            <DialogHeader>
              <DialogTitle>Запись на просмотр</DialogTitle>
              <DialogDescription id="vr-desc">Войдите в аккаунт, чтобы отправить заявку и отслеживать её статус в личном кабинете.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button asChild variant="outline">
                <Link href={`/register?next=${encodeURIComponent(pathname)}`}>Регистрация</Link>
              </Button>
              <Button asChild>
                <Link href={`/login?next=${encodeURIComponent(pathname)}`}>
                  <LogIn /> Войти
                </Link>
              </Button>
            </DialogFooter>
          </>
        ) : done ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <CheckCircle2 className="size-12 text-forest" strokeWidth={1.4} aria-hidden />
            <DialogTitle className="mt-4">Заявка отправлена</DialogTitle>
            <DialogDescription id="vr-desc" className="mt-2 max-w-sm">
              Риелтор свяжется с вами, чтобы подтвердить время. Статус заявки отображается в личном кабинете.
            </DialogDescription>
            <div className="mt-6 flex gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>
                Закрыть
              </Button>
              <Button asChild>
                <Link href="/account/requests">Мои заявки</Link>
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={form.handleSubmit((v) => mutation.mutate(v))} noValidate>
            <DialogHeader>
              <p className="eyebrow">Запись на просмотр</p>
              <DialogTitle className="line-clamp-2">{propertyTitle}</DialogTitle>
              <DialogDescription id="vr-desc">Просмотры проводятся ежедневно с 08:00 до 21:00.</DialogDescription>
            </DialogHeader>
            <DialogBody className="grid gap-4 sm:grid-cols-2">
              <Field label="Имя" htmlFor="vr-name" error={errors.client_name?.message} required className="sm:col-span-2">
                <Input id="vr-name" autoComplete="name" aria-invalid={!!errors.client_name} {...form.register("client_name")} />
              </Field>
              <Field label="Телефон" htmlFor="vr-phone" error={errors.client_phone?.message} required>
                <Input id="vr-phone" type="tel" autoComplete="tel" placeholder="+996 700 000 000" aria-invalid={!!errors.client_phone} {...form.register("client_phone")} />
              </Field>
              <Field label="Email" htmlFor="vr-email" error={errors.client_email?.message} required>
                <Input id="vr-email" type="email" autoComplete="email" aria-invalid={!!errors.client_email} {...form.register("client_email")} />
              </Field>
              <Field label="Дата" htmlFor="vr-date" error={errors.preferred_date?.message} required>
                <Input id="vr-date" type="date" min={todayIso()} max={todayIso(90)} aria-invalid={!!errors.preferred_date} {...form.register("preferred_date")} />
              </Field>
              <Field label="Время" htmlFor="vr-time" error={errors.preferred_time?.message} required>
                <NativeSelect id="vr-time" aria-invalid={!!errors.preferred_time} {...form.register("preferred_time")}>
                  {TIMES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Комментарий" htmlFor="vr-comment" error={errors.comment?.message} className="sm:col-span-2">
                <Textarea id="vr-comment" rows={3} placeholder="Например: интересует возможность ипотеки" {...form.register("comment")} />
              </Field>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Отмена
              </Button>
              <Button type="submit" loading={mutation.isPending}>
                <CalendarCheck /> Отправить заявку
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
